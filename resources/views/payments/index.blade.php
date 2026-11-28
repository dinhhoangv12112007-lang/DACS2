@extends('layouts.app')
@section('title', 'Thanh toán')
@section('page-title', 'Thanh toán')
@section('content')
<div class="card p-3 mb-4">
    <h5>Phiên chờ thanh toán</h5>
    <div class="table-responsive">
        <table class="table align-middle">
            <thead>
                <tr>
                    <th>Biển số</th>
                    <th>Thời điểm xe ra</th>
                    <th>Phí</th>
                    <th>Thanh toán</th>
                </tr>
            </thead>
            <tbody>
                @forelse($sessions as $s)
                    <tr>
                        <td>{{ $s->vehicle->plate_number ?? 'N/A' }}</td>
                        <td>{{ $s->exit_at?->format('d/m/Y H:i') }}</td>
                        <td>{{ number_format($s->fee) }} VNĐ</td>
                        <td>
                            <form method="POST" action="{{ route('payments.store', $s) }}" class="d-flex gap-2">
                                @csrf
                                <select class="form-select" name="method">
                                    <option value="CASH">Tiền mặt</option>
                                    <option value="BANK_TRANSFER">Chuyển khoản</option>
                                </select>
                                <button class="btn btn-success">Thu tiền</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="4" class="text-center text-muted py-3">Không có phiên chờ thanh toán.</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $sessions->links() }}
</div>

<div class="card p-3">
    <h5>Lịch sử thanh toán</h5>
    <div class="table-responsive">
        <table class="table align-middle">
            <thead>
                <tr>
                    <th>Biển số</th>
                    <th>Tiền</th>
                    <th>Phương thức</th>
                    <th>Thời gian</th>
                    <th>Thu bởi</th>
                </tr>
            </thead>
            <tbody>
                @forelse($payments as $p)
                    <tr>
                        <td>{{ $p->session->vehicle->plate_number ?? 'N/A' }}</td>
                        <td>{{ number_format($p->amount) }} VNĐ</td>
                        <td>{{ $p->method }}</td>
                        <td>{{ $p->paid_at->format('d/m/Y H:i') }}</td>
                        <td>{{ $p->user->name ?? 'N/A' }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="5" class="text-center text-muted py-3">Chưa có giao dịch thanh toán nào.</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $payments->links() }}
</div>
@endsection
