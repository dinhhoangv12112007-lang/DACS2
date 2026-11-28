@extends('layouts.app')
@section('title', 'Xác nhận xe ra')
@section('page-title', 'Xác nhận xe ra')
@section('content')
<div class="card p-4" style="max-width:600px">
    <h4>Thông tin phiên gửi</h4>
    <p>Biển số: <b>{{ $session->vehicle->plate_number }}</b></p>
    <p>Vị trí: {{ $session->slot->code }}</p>
    <p>Giờ vào: {{ $session->entry_at->format('d/m/Y H:i') }}</p>
    <p>Thời gian: {{ max(1, (int) ceil($session->entry_at->diffInMinutes(now()) / 60)) }} giờ (tạm tính)</p>
    <h3>Phí gửi: {{ number_format($fee) }} VNĐ</h3>
    <p class="text-muted">Quy tắc demo: 10.000 VNĐ mỗi giờ, làm tròn lên, tối thiểu 1 giờ.</p>

    <form method="POST" action="{{ route('sessions.exit', $session) }}" class="d-flex gap-2">
        @csrf
        <button class="btn btn-warning" data-confirm="Xác nhận cho xe {{ $session->vehicle->plate_number }} ra khỏi bãi?">Xác nhận xe ra &amp; tính phí</button>
        <a href="{{ route('sessions.index') }}" class="btn btn-secondary">Quay lại</a>
    </form>
</div>
@endsection
