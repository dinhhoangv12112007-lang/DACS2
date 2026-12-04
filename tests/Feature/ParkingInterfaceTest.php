<?php

namespace Tests\Feature;

use App\Models\ParkingSession;
use App\Models\ParkingSlot;
use App\Models\User;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Foundation\Testing\RefreshDatabase;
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

    public function test_login_renders_plain_html_with_theme_bootstrap(): void
    {
        $this->get('/login')->assertOk()
            ->assertSee('/js/theme-init.js', false)
            ->assertSee('/js/app.js', false)
            ->assertSee('id="page-data"', false)
            ->assertDontSee('@vite', false);
        $this->getJson('/login')->assertOk()->assertJsonPath('page', 'Auth/Login')->assertJsonStructure(['csrfToken', 'auth', 'data']);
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
            $response = $this->getJson($url)->assertOk()
                ->assertJsonPath('page', $component)
                ->assertJsonPath('auth.user.role', 'admin')
                ->assertJsonStructure(['navBadges', 'csrfToken']);
            foreach ($contract as $prop) {
                $response->assertJsonStructure(['data' => [$prop]]);
            }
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
        $this->getJson("/sessions/{$session->id}/exit")->assertOk()
            ->assertJsonPath('page', 'Sessions/Exit')->assertJsonPath('data.fee', 10000);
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
        $this->getJson('/parking-slots?status=BLOCKED')->assertOk()
            ->assertJsonPath('data.slots.0.status', 'BLOCKED');
        $this->post('/sessions/entry', [])->assertSessionHasErrors(['plate_number', 'vehicle_type', 'slot_id']);
        $this->getJson('/vehicles?search=no-match')->assertOk()
            ->assertJsonPath('data.vehicles.total', 0);
        $this->get('/payments/export?method=CASH')->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_json_writes_redirect_to_get_and_keep_flash_and_errors(): void
    {
        $this->withHeader('Accept', 'application/json')->followingRedirects();
        $this->from('/login')->postJson('/login', ['email' => 'admin@parking.local', 'password' => 'wrong'])
            ->assertOk()->assertJsonPath('page', 'Auth/Login')->assertJsonStructure(['errors' => ['email']]);
        $this->followingRedirects()->postJson('/login', ['email' => 'admin@parking.local', 'password' => 'Parking@123'])
            ->assertOk()->assertJsonPath('page', 'Dashboard/Index')->assertJsonPath('auth.user.role', 'admin');
        $slot = ParkingSlot::where('status', 'AVAILABLE')->firstOrFail();
        $this->followingRedirects()->from('/parking-slots')->patchJson("/parking-slots/{$slot->id}/status", ['status' => 'RESERVED'])
            ->assertOk()->assertJsonPath('page', 'ParkingSlots/Index')->assertJsonStructure(['flash' => ['success']]);
        $this->followingRedirects()->postJson('/logout')->assertOk()->assertJsonPath('page', 'Auth/Login')->assertJsonPath('auth.user', null);
    }

    public function test_patch_json_uses_303_and_the_frontend_bootstrap_is_safe(): void
    {
        $user = $this->userFor('admin');
        $attack = '</script><script>alert(1)</script>';
        $user->forceFill(['name' => $attack])->save();
        $this->actingAs($user);
        $slot = ParkingSlot::where('status', 'AVAILABLE')->firstOrFail();
        $this->from('/parking-slots')->patchJson("/parking-slots/{$slot->id}/status", ['status' => 'BLOCKED'])
            ->assertStatus(303)->assertRedirect('/parking-slots');
        $html = $this->get('/')->assertOk()->assertHeader('Vary', 'Accept')
            ->assertDontSee($attack, false)->getContent();
        preg_match('/<script id="page-data" type="application\/json">(.*?)<\/script>/s', $html, $matches);
        $initial = json_decode($matches[1], true, flags: JSON_THROW_ON_ERROR);
        $this->assertSame($attack, $initial['auth']['user']['name']);
        $this->assertSame('Dashboard/Index', $initial['page']);
        $this->assertArrayNotHasKey('password', $initial['auth']['user']);
        $this->assertNotEmpty($initial['csrfToken']);
    }

    public function test_json_guests_and_cashiers_cannot_bypass_authorization(): void
    {
        $this->getJson('/sessions')->assertUnauthorized();
        $this->actingAs($this->userFor('cashier'));
        $session = ParkingSession::where('status', 'ACTIVE')->firstOrFail();
        foreach (['exit', 'cancel', 'lost-ticket'] as $action) {
            $this->postJson("/sessions/{$session->id}/{$action}")->assertForbidden();
        }
        $this->postJson('/sessions/entry', [])->assertForbidden();
        $this->postJson("/payments/{$session->id}", ['method' => 'INVALID'])
            ->assertUnprocessable()->assertJsonValidationErrors('method');
    }

    public function test_entry_constraints_and_occupied_slot_protection_are_preserved(): void
    {
        $this->actingAs($this->userFor('operator'));
        $slot = ParkingSlot::where('status', 'AVAILABLE')->where('vehicle_type', 'CAR')->firstOrFail();
        $this->postJson('/sessions/entry', ['plate_number' => 'TEST-BIKE', 'vehicle_type' => 'MOTORBIKE', 'slot_id' => $slot->id])
            ->assertSessionHas('error');
        $this->assertSame('AVAILABLE', $slot->fresh()->status);
        $session = ParkingSession::where('status', 'ACTIVE')->firstOrFail();
        $this->postJson('/sessions/entry', ['plate_number' => $session->vehicle->plate_number, 'vehicle_type' => 'CAR', 'slot_id' => $slot->id])
            ->assertSessionHas('error');
        $this->patchJson("/parking-slots/{$session->slot->id}/status", ['status' => 'AVAILABLE'])
            ->assertSessionHas('error');
        $this->assertSame('OCCUPIED', $session->slot->fresh()->status);
    }

    public function test_csrf_is_required_and_rotates_across_login_and_logout(): void
    {
        $middleware = new class($this->app, $this->app['encrypter']) extends PreventRequestForgery
        {
            protected function runningUnitTests()
            {
                return false;
            }
        };
        $this->app->instance(PreventRequestForgery::class, $middleware);
        $this->withSession(['_token' => 'frontend-test-token'])
            ->postJson('/login', ['email' => 'admin@parking.local', 'password' => 'Parking@123'])
            ->assertStatus(419);
        $this->withHeader('X-CSRF-TOKEN', 'frontend-test-token')
            ->postJson('/login', ['email' => 'admin@parking.local', 'password' => 'Parking@123'])
            ->assertRedirect('/');
        $token = $this->getJson('/')->assertOk()->json('csrfToken');
        $this->assertNotSame('frontend-test-token', $token);
        $this->postJson('/logout')->assertStatus(419);
        $this->withHeader('X-CSRF-TOKEN', $token)->postJson('/logout')->assertRedirect('/login');
        $this->assertGuest();
    }
}
