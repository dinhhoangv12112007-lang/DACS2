@extends('layouts.app')
@section('title', 'Vị trí đỗ | Smart Parking')
@section('page-title', 'Vị trí đỗ xe')
@section('content')
<div class="welcome">
    <div>
        <h1>Sơ đồ vị trí</h1>
        <p>Danh sách vị trí và trạng thái hiện tại.</p>
    </div>
</div>

<div class="panel">
    <div class="d-flex flex-wrap gap-2 mb-3 align-items-center">
        <span class="legend available"></span> Trống
        <span class="legend occupied ms-2"></span> Đang sử dụng
        <span class="legend reserved ms-2"></span> Đặt trước
        <span class="legend maintenance ms-2"></span> Bảo trì/Khóa
    </div>

    <div class="slot-grid">
        @forelse($slots as $slot)
            <div class="slot-card {{ strtolower($slot->status) }}">
                <strong>{{ $slot->code }}</strong>
                <small>{{ $slot->zone }} · Tầng {{ $slot->floor }} · {{ $slot->vehicle_type }}</small>
                <span>{{ $slot->status }}</span>

                @if(in_array(auth()->user()->role, ['admin', 'operator'], true) && $slot->status !== 'OCCUPIED')
                    <form method="POST" action="{{ route('parking-slots.status', $slot) }}" class="mt-auto pt-2">
                        @csrf
                        @method('PATCH')
                        <select name="status" class="form-select form-select-sm" onchange="this.form.submit()">
                            @foreach(['AVAILABLE' => 'Trống', 'RESERVED' => 'Đặt trước', 'MAINTENANCE' => 'Bảo trì', 'BLOCKED' => 'Khóa'] as $value => $label)
                                <option value="{{ $value }}" @selected($slot->status === $value)>{{ $label }}</option>
                            @endforeach
                        </select>
                    </form>
                @endif
            </div>
        @empty
            <div class="text-muted">Chưa có vị trí đỗ. Tạo dữ liệu vị trí bằng Seeder.</div>
        @endforelse
    </div>

    {{ $slots->links() }}
</div>
@endsection
