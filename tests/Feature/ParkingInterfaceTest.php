<?php

namespace Tests\Feature;

use App\Models\ParkingSession;
use App\Models\ParkingSlot;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ParkingInterfaceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    private function userFor(string $role): User
    {
        return User::where('role', $role)->firstOrFail();
    }

    public function test_login_renders_the_react_page_with_theme_bootstrap(): void
    {
        $this->get('/login')->assertOk()
            ->assertSee('prefers-color-scheme: dark', false)
            ->assertInertia(fn (Assert $page) => $page->component('Auth/Login'));
    }

    public function test_all_authorized_pages_keep_their_existing_data_contract(): void
    {
        $this->actingAs($this->userFor('admin'));
        $pages = [
            '/' => ['Dashboard/Index', 'stats', 'revenueChart', 'recentSessions'],
            '/parking-slots' => ['ParkingSlots/Index', 'slots', 'floors', 'summary'],
            '/vehicles' => ['Vehicles/Index', 'vehicles', 'filters'],
            '/sessions' => ['Sessions/Index', 'sessions', 'availableSlots'],
            '/payments' => ['Payments/Index', 'sessions', 'payments', 'summary'],
        ];
        foreach ($pages as $url => $contract) {
            $component = array_shift($contract);
            $this->get($url)->assertOk()->assertInertia(function (Assert $page) use ($component, $contract) {
                $page->component($component)->where('auth.user.role', 'admin')->has('navBadges');
                foreach ($contract as $prop) {
                    $page->has($prop);
                }
            });
        }
    }

    public function test_authentication_and_logout_are_unchanged(): void
    {
        $this->post('/login', ['email' => 'admin@parking.local', 'password' => 'wrong'])
            ->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->post('/login', ['email' => 'admin@parking.local', 'password' => 'Parking@123'])
            ->assertRedirect('/');
        $this->assertAuthenticatedAs($this->userFor('admin'));
        $this->post('/logout')->assertRedirect('/login');
        $this->assertGuest();
    }

    public function test_cashier_permissions_still_protect_gate_operations(): void
    {
        $this->actingAs($this->userFor('cashier'));
        foreach (['/', '/parking-slots', '/vehicles', '/payments'] as $url) {
            $this->get($url)->assertOk();
        }
        $this->get('/sessions')->assertForbidden();
        $this->post('/sessions/entry', [])->assertForbidden();
        $slot = ParkingSlot::firstOrFail();
        $this->patch("/parking-slots/{$slot->id}/status", ['status' => 'BLOCKED'])->assertForbidden();
    }

    public function test_entry_exit_and_payment_flow_preserves_fees_and_slot_status(): void
    {
        $this->actingAs($this->userFor('operator'));
        $slot = ParkingSlot::where('status', 'AVAILABLE')->where('vehicle_type', 'CAR')->firstOrFail();
        $this->from('/sessions')->post('/sessions/entry', [
            'plate_number' => '30a-test01', 'vehicle_type' => 'CAR', 'slot_id' => $slot->id,
        ])->assertRedirect('/sessions')->assertSessionHas('success');
        $session = ParkingSession::where('parking_slot_id', $slot->id)->latest('id')->firstOrFail();
        $this->assertSame('30A-TEST01', $session->vehicle->plate_number);
        $this->assertSame('OCCUPIED', $slot->fresh()->status);
        $this->get("/sessions/{$session->id}/exit")->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Sessions/Exit')->where('fee', 10000));
        $this->travel(61)->minutes();
        $this->post("/sessions/{$session->id}/exit")->assertRedirect('/payments');
        $this->assertSame('COMPLETED', $session->fresh()->status);
        $this->assertEquals(20000, $session->fresh()->fee);
        $this->assertSame('AVAILABLE', $slot->fresh()->status);
        $this->actingAs($this->userFor('cashier'))->from('/payments')
            ->post("/payments/{$session->id}", ['method' => 'CASH'])
            ->assertRedirect('/payments')->assertSessionHas('success');
        $this->assertDatabaseHas('payments', ['parking_session_id' => $session->id, 'amount' => 20000, 'method' => 'CASH']);
        $this->post("/payments/{$session->id}", ['method' => 'CASH'])->assertSessionHas('error');
        $this->assertSame(1, $session->fresh()->payment()->count());
    }

    public function test_cancel_and_lost_ticket_keep_existing_business_rules(): void
    {
        $this->actingAs($this->userFor('operator'));
        $cancel = ParkingSession::where('status', 'ACTIVE')->firstOrFail();
        $this->post("/sessions/{$cancel->id}/cancel")->assertSessionHas('success');
        $this->assertSame('CANCELLED', $cancel->fresh()->status);
        $this->assertEquals(0, $cancel->fresh()->fee);
        $this->assertSame('AVAILABLE', $cancel->slot->fresh()->status);
        $lost = ParkingSession::where('status', 'ACTIVE')->firstOrFail();
        $this->post("/sessions/{$lost->id}/lost-ticket")->assertRedirect('/payments');
        $this->assertSame('LOST_TICKET', $lost->fresh()->status);
        $this->assertGreaterThanOrEqual(60000, $lost->fresh()->fee);
        $this->assertSame('AVAILABLE', $lost->slot->fresh()->status);
        $this->post("/payments/{$lost->id}", ['method' => 'BANK_TRANSFER'])->assertSessionHas('success');
        $this->assertDatabaseHas('payments', ['parking_session_id' => $lost->id, 'method' => 'BANK_TRANSFER']);
    }

    public function test_slot_changes_filters_validation_and_csv_export_work(): void
    {
        $this->actingAs($this->userFor('admin'));
        $slot = ParkingSlot::where('status', 'AVAILABLE')->firstOrFail();
        $this->patch("/parking-slots/{$slot->id}/status", ['status' => 'BLOCKED'])->assertSessionHas('success');
        $this->assertSame('BLOCKED', $slot->fresh()->status);
        $this->get('/parking-slots?status=BLOCKED')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('slots.0.status', 'BLOCKED'));
        $this->post('/sessions/entry', [])->assertSessionHasErrors(['plate_number', 'vehicle_type', 'slot_id']);
        $this->get('/vehicles?search=no-match')->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('vehicles.total', 0));
        $this->get('/payments/export?method=CASH')->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }
}
