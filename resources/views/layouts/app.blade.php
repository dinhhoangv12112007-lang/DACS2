<!doctype html>
<html lang="vi">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>@yield('title', 'Smart Parking')</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/app.css') }}">
</head>
<body>
<div class="shell">
    <aside class="sidebar">
        <div class="brand">🚘 SmartParking</div>
        <nav>
            <a href="{{ route('dashboard') }}" class="{{ request()->routeIs('dashboard') ? 'active' : '' }}">▦ Dashboard</a>
            <a href="{{ route('parking-slots.index') }}" class="{{ request()->routeIs('parking-slots.*') ? 'active' : '' }}">▣ Vị trí đỗ</a>
            <a href="{{ route('vehicles.index') }}" class="{{ request()->routeIs('vehicles.*') ? 'active' : '' }}">🚗 Phương tiện</a>

            <span class="nav-label">Nghiệp vụ</span>
            @if(in_array(auth()->user()->role, ['admin', 'operator'], true))
                <a href="{{ route('sessions.index') }}" class="{{ request()->routeIs('sessions.*') ? 'active' : '' }}">⇥ Xe vào / ra</a>
            @endif
            @if(in_array(auth()->user()->role, ['admin', 'cashier', 'operator'], true))
                <a href="{{ route('payments.index') }}" class="{{ request()->routeIs('payments.*') ? 'active' : '' }}">₫ Thanh toán</a>
            @endif

            <span class="nav-label">Hệ thống</span>
            <a href="#">⚙ Cài đặt <small>Coming soon</small></a>
        </nav>
    </aside>

    <main class="main">
        <header class="topbar">
            <div>
                <div class="eyebrow">PARKING MANAGEMENT</div>
                <strong>@yield('page-title', 'Dashboard')</strong>
            </div>
            <div class="top-user">
                <span class="status-dot"></span>
                {{ auth()->user()->name }} ({{ auth()->user()->role }})
                <form method="POST" action="{{ route('logout') }}">
                    @csrf
                    <button class="btn btn-sm btn-outline-secondary">Đăng xuất</button>
                </form>
            </div>
        </header>

        <div class="content">
            @if(session('success'))
                <div class="alert alert-success">{{ session('success') }}</div>
            @endif
            @if(session('error'))
                <div class="alert alert-danger">{{ session('error') }}</div>
            @endif
            @if($errors->any())
                <div class="alert alert-danger mb-3">
                    <ul class="mb-0 ps-3">
                        @foreach($errors->all() as $error)
                            <li>{{ $error }}</li>
                        @endforeach
                    </ul>
                </div>
            @endif

            @yield('content')
        </div>
    </main>
</div>
<script src="{{ asset('js/app.js') }}"></script>
</body>
</html>
