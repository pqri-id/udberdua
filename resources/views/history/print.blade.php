<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Laporan Histori Stok — {{ now()->format('d-m-Y') }}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Inter', sans-serif; font-size: 11px; color: #1a1a2e; background: #fff; line-height: 1.5; }
        .page { max-width: 960px; margin: 0 auto; padding: 32px 40px; }

        .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 20px; border-bottom: 3px solid #0284c7; margin-bottom: 24px; }
        .company-name { font-size: 22px; font-weight: 800; color: #1a1a2e; letter-spacing: -0.5px; }
        .company-sub  { font-size: 11px; color: #6b7280; margin-top: 2px; }
        .title-block { text-align: right; }
        .title { font-size: 16px; font-weight: 700; color: #0284c7; }
        .period { font-size: 11px; color: #6b7280; margin-top: 3px; }

        .filters-box { background: #f0f9ff; border: 1px solid #bae6fd; padding:12px; border-radius: 8px; margin-bottom: 24px; display: flex; gap: 24px; }
        .filter-item { font-size: 10.5px; }
        .filter-lbl { color: #0369a1; font-weight: 600; text-transform: uppercase; margin-right: 6px; }
        .filter-val { font-weight: 700; color: #0f172a; }

        .table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 10.5px; }
        .table th { background: #0f172a; color: #fff; font-weight: 600; padding: 9px 10px; text-align: left; text-transform: uppercase; letter-spacing: 0.5px; }
        .table th.center { text-align: center; }
        .table td { padding: 8px 10px; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
        .table tbody tr:nth-child(even) { background: #f8fafc; }
        
        .badge { display:inline-block; padding:2px 8px; border-radius:99px; font-size:9.5px; font-weight:600; }
        .badge-in  { background: #dcfce7; color: #166534; }
        .badge-out { background: #fee2e2; color: #991b1b; }
        .badge-adj { background: #fef08a; color: #854d0e; }

        .val-in  { color: #059669; font-weight: 700; }
        .val-out { color: #dc2626; font-weight: 700; }
        
        .footer { margin-top: 32px; padding-top: 14px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; font-size: 9.5px; color: #64748b; }
        .sig { width:160px; border-bottom:1px solid #475569; margin:50px auto 6px; }
        
        @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .page { padding: 16px 24px; }
            .no-print { display: none !important; }
            tr { page-break-inside: avoid; }
        }
        .print-btn { position: fixed; bottom: 24px; right: 24px; background: #0284c7; color: #fff; border: none; border-radius: 50px; padding: 12px 24px; font-size: 13px; font-weight: 600; cursor: pointer; box-shadow: 0 4px 20px rgba(2,132,199,0.4); display: flex; align-items: center; gap: 8px; z-index: 99; }
        .print-btn:hover { background: #0369a1; }
        @media print { .print-btn { display: none; } }
    </style>
</head>
<body>

<div class="page">
    <div class="header">
        <div>
            <div class="company-name">{{ config('app.name', 'Toko') }}</div>
            <div class="company-sub">Sistem Manajemen Toko</div>
        </div>
        <div class="title-block">
            <div class="title">Laporan Histori Pergerakan Stok</div>
            <div class="period">Dicetak: {{ now()->translatedFormat('d F Y, H:i') }} WIB</div>
        </div>
    </div>

    @if(array_filter($filters))
    <div class="filters-box">
        @if(!empty($filters['start_date']) || !empty($filters['end_date']))
            <div class="filter-item">
                <span class="filter-lbl">Periode:</span>
                <span class="filter-val">
                    {{ $filters['start_date'] ? \Carbon\Carbon::parse($filters['start_date'])->format('d/m/Y') : 'Awal' }}
                    s/d 
                    {{ $filters['end_date'] ? \Carbon\Carbon::parse($filters['end_date'])->format('d/m/Y') : 'Akhir' }}
                </span>
            </div>
        @endif
        @if(!empty($filters['type']))
            <div class="filter-item">
                <span class="filter-lbl">Tipe:</span>
                <span class="filter-val">
                    @if($filters['type'] == 'in') Masuk
                    @elseif($filters['type'] == 'out') Keluar
                    @elseif($filters['type'] == 'adjust') Penyesuaian
                    @endif
                </span>
            </div>
        @endif
        @if(!empty($filters['product_id']) && $product)
            <div class="filter-item">
                <span class="filter-lbl">Produk:</span>
                <span class="filter-val">{{ $product->name }}</span>
            </div>
        @endif
    </div>
    @endif

    <table class="table">
        <thead>
            <tr>
                <th style="width:30px">No</th>
                <th>Tanggal</th>
                <th>Produk</th>
                <th>Kategori</th>
                <th class="center">Tipe</th>
                <th class="center">Perubahan</th>
                <th class="center">Seb.</th>
                <th class="center">Set.</th>
                <th>Keterangan</th>
            </tr>
        </thead>
        <tbody>
            @php $rowNum = 0; @endphp
            @forelse($histories as $h)
            @php $rowNum++; @endphp
            <tr>
                <td style="color:#64748b">{{ $rowNum }}</td>
                <td style="white-space:nowrap;color:#475569">{{ \Carbon\Carbon::parse($h->date)->format('d/m/Y') }}</td>
                <td style="font-weight:500">{{ $h->product->name ?? '-' }}</td>
                <td style="color:#64748b">{{ $h->product->category->name ?? '-' }}</td>
                <td class="center">
                    @if($h->type == 'in') <span class="badge badge-in">Masuk</span>
                    @elseif($h->type == 'out') <span class="badge badge-out">Keluar</span>
                    @else <span class="badge badge-adj">Adjust</span>
                    @endif
                </td>
                <td class="center {{ $h->qty_change > 0 ? 'val-in' : 'val-out' }}">
                    {{ $h->qty_change > 0 ? '+' : ($h->qty_change < 0 ? '-' : '') }}{{ $h->formatted_qty_change_abs }}
                </td>
                <td class="center" style="color:#64748b">{{ $h->formatted_qty_before }}</td>
                <td class="center" style="font-weight:600">{{ $h->formatted_qty_after }}</td>
                <td style="color:#475569;font-size:10px">{{ $h->notes ?? '-' }}</td>
            </tr>
            @empty
            <tr>
                <td colspan="9" style="text-align:center;padding:24px;color:#94a3b8">Tidak ada data histori stok yang ditemukan dengan filter tersebut.</td>
            </tr>
            @endforelse
        </tbody>
    </table>

    <div class="footer">
        <div>
            <div>{{ config('app.name') }} — Laporan Histori Stok</div>
            <div>Total: {{ $histories->count() }} record</div>
        </div>
        <div style="text-align:center">
            <div class="sig"></div>
            <div style="font-size:10px;color:#475569;font-weight:500">Disetujui oleh</div>
        </div>
    </div>
</div>

<button class="print-btn no-print" onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
<script>
    window.addEventListener('load', () => setTimeout(() => window.print(), 600));
</script>

</body>
</html>
