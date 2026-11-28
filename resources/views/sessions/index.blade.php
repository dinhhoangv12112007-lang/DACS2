@extends('layouts.app')
@section('title', 'Phiên gửi xe')
@section('page-title', 'Xe vào / ra')
@section('content')
<div class="card p-3 mb-4">
    <h5>Ghi nhận xe vào</h5>
    <form method="POST" action="{{ route('sessions.entry') }}" class="row g-2">
        @csrf
        <div class="col-md-3">
            <input class="form-control" name="plate_number" placeholder="Biển số xe" value="{{ old('plate_number') }}" required>
        </div>
        <div class="col-md-2">
            <select class="form-select" name="vehicle_type">
                @foreach(['CAR' => 'Ô tô', 'MOTORBIKE' => 'Xe máy', 'ELECTRIC' => 'Xe điện', 'BICYCLE' => 'Xe đạp', 'OTHER' => 'Khác'] as $type => $label)
                    <option value="{{ $type }}" @selected(old('vehicle_type', 'CAR') === $type)>{{ $label }}</option>
                @endforeach
            </select>
        </div>
        <div class="col-md-3">
            <select class="form-select" name="slot_id" required>
                <option value="">Chọn vị trí trống</option>
                @foreach($availableSlots as $slot)
                    <option value="{{ $slot->id }}" @selected((string) old('slot_id') === (string) $slot->id)>
                        {{ $slot->code }} ({{ $slot->vehicle_type }})
                    </option>
                @endforeach
            </select>
        </div>
        <div class="col-md-2">
            <input class="form-control" name="owner_name" placeholder="Tên khách" value="{{ old('owner_name') }}">
        </div>
        <div class="col-md-2">
            <button class="btn btn-success w-100">Xe vào</button>
        </div>
    </form>
</div>

<div class="card p-3">
    <h5>Danh sách phiên</h5>
    <div class="table-responsive">
        <table class="table">
            <thead>
                <tr>
                    <th>Biển số</th>
                    <th>Vị trí</th>
                    <th>Giờ vào</th>
                    <th>Giờ ra</th>
                    <th>Phí</th>
                    <th>Trạng thái</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>
                @forelse($sessions as $s)
                    <tr>
                        <td>{{ $s->vehicle->plate_number ?? 'N/A' }}</td>
                        <td>{{ $s->slot->code ?? '—' }}</td>
                        <td>{{ $s->entry_at?->format('d/m/Y H:i') }}</td>
                        <td>{{ $s->exit_at?->format('d/m/Y H:i') ?? '-' }}</td>
                        <td>{{ number_format($s->fee) }}</td>
                        <td>{{ $s->status }}</td>
                        <td>
                            @if($s->status === 'ACTIVE')
                                <a class="btn btn-sm btn-warning" href="{{ route('sessions.exit-preview', $s) }}">Xe ra</a>
                            @endif
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="7" class="text-center text-muted py-4">Chưa có phiên gửi xe nào.</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
        {{ $sessions->links() }}
    </div>
</div>
@endsection
