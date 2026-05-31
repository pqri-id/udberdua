<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Laporan Arus Kas — {{ $startDate }} s/d {{ $endDate }}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        body {
            font-family: 'Inter', sans-serif;
            font-size: 11px;
            color: #1a1a2e;
            background: #fff;
            line-height: 1.5;
        }

        /* ── Page Layout ─────────────────────────────── */
        .page {
            max-width: 900px;
            margin: 0 auto;
            padding: 32px 40px;
        }

        /* ── Header ──────────────────────────────────── */
        .report-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            padding-bottom: 20px;
            border-bottom: 3px solid #7c3aed;
            margin-bottom: 24px;
        }
        .company-name {
            font-size: 22px;
            font-weight: 800;
            color: #1a1a2e;
            letter-spacing: -0.5px;
        }
        .company-sub {
            font-size: 11px;
            color: #6b7280;
            margin-top: 2px;
        }
        .report-title-block { text-align: right; }
        .report-title {
            font-size: 16px;
            font-weight: 700;
            color: #7c3aed;
        }
        .report-period {
            font-size: 11px;
            color: #6b7280;
            margin-top: 3px;
        }
        .report-meta {
            font-size: 10px;
            color: #9ca3af;
            margin-top: 2px;
        }

        /* ── Section Title ───────────────────────────── */
        .section-title {
            font-size: 12px;
            font-weight: 700;
            color: #374151;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            margin-bottom: 10px;
            padding-bottom: 6px;
            border-bottom: 1px solid #e5e7eb;
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .section-title::before {
            content: '';
            display: inline-block;
            width: 3px;
            height: 14px;
            background: #7c3aed;
            border-radius: 2px;
        }

        /* ── Summary Cards Grid ──────────────────────── */
        .cards-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            margin-bottom: 24px;
        }
        .card {
            border-radius: 10px;
            padding: 14px;
            border: 1px solid #e5e7eb;
        }
        .card-label {
            font-size: 9px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #6b7280;
            margin-bottom: 6px;
        }
        .card-value {
            font-size: 14px;
            font-weight: 800;
            line-height: 1.2;
        }
        .card-sub {
            font-size: 9px;
            color: #9ca3af;
            margin-top: 3px;
        }
        .card-income  { background: #ecfdf5; border-color: #6ee7b7; }
        .card-expense { background: #fef2f2; border-color: #fca5a5; }
        .card-purchase{ background: #fffbeb; border-color: #fcd34d; }
        .card-change  { background: #eff6ff; border-color: #93c5fd; }
        .card-gross   { background: #f5f3ff; border-color: #c4b5fd; }
        .card-net     { background: #f0fdf4; border-color: #86efac; }
        .text-green  { color: #059669; }
        .text-red    { color: #dc2626; }
        .text-amber  { color: #d97706; }
        .text-blue   { color: #2563eb; }
        .text-purple { color: #7c3aed; }
        .text-emerald{ color: #10b981; }

        /* ── Analysis Box ────────────────────────────── */
        .analysis-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 24px;
        }
        .analysis-card {
            border-radius: 10px;
            padding: 16px;
            border: 1px solid #e5e7eb;
            background: #f9fafb;
        }
        .analysis-summary {
            padding: 16px;
            border-radius: 10px;
            border: 2px solid #7c3aed;
            background: #faf5ff;
            margin-bottom: 24px;
        }
        .analysis-summary h4 {
            font-size: 12px;
            font-weight: 700;
            color: #7c3aed;
            margin-bottom: 10px;
        }
        .analysis-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 4px 0;
            border-bottom: 1px dashed #e5e7eb;
            font-size: 11px;
        }
        .analysis-row:last-child { border-bottom: none; }
        .analysis-row .label { color: #6b7280; }
        .analysis-row .val { font-weight: 600; }
        .analysis-row .val-lg { font-weight: 800; font-size: 13px; }

        /* ── Table ───────────────────────────────────── */
        .data-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 24px;
            font-size: 10.5px;
        }
        .data-table th {
            background: #1a1a2e;
            color: #fff;
            font-weight: 600;
            padding: 9px 12px;
            text-align: left;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.4px;
        }
        .data-table th:last-child,
        .data-table th.right { text-align: right; }
        .data-table td {
            padding: 8px 12px;
            border-bottom: 1px solid #f3f4f6;
            vertical-align: middle;
        }
        .data-table tbody tr:hover { background: #f9fafb; }
        .data-table tbody tr:nth-child(even) { background: #fafafa; }
        .badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 99px;
            font-size: 9.5px;
            font-weight: 600;
        }
        .badge-income  { background: #d1fae5; color: #065f46; }
        .badge-expense { background: #fee2e2; color: #991b1b; }
        .amount-income  { color: #059669; font-weight: 600; }
        .amount-expense { color: #dc2626; font-weight: 600; }
        .table-footer td {
            background: #1a1a2e;
            color: #fff;
            font-weight: 700;
            padding: 10px 12px;
        }

        /* ── Filter info tag ─────────────────────────── */
        .filter-tag {
            display: inline-block;
            background: #ede9fe;
            color: #7c3aed;
            border-radius: 6px;
            padding: 2px 8px;
            font-size: 10px;
            font-weight: 600;
            margin-left: 6px;
        }

        /* ── Footer ──────────────────────────────────── */
        .report-footer {
            margin-top: 32px;
            padding-top: 14px;
            border-top: 1px solid #e5e7eb;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 9.5px;
            color: #9ca3af;
        }
        .signature-block {
            text-align: center;
        }
        .signature-line {
            width: 160px;
            border-bottom: 1px solid #374151;
            margin: 50px auto 6px;
        }

        /* ── Trend Analysis ──────────────────────────── */
        .analysis-detail p {
            font-size: 10.5px;
            line-height: 1.7;
            color: #374151;
            margin-bottom: 6px;
        }
        .analysis-detail strong { color: #1a1a2e; }
        .highlight-box {
            display: inline-block;
            padding: 1px 6px;
            border-radius: 4px;
            font-weight: 700;
        }
        .hl-green  { background: #d1fae5; color: #065f46; }
        .hl-red    { background: #fee2e2; color: #991b1b; }
        .hl-purple { background: #ede9fe; color: #5b21b6; }

        /* ── Print only ──────────────────────────────── */
        @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .page { padding: 16px 24px; }
            .no-print { display: none !important; }
            table { page-break-inside: auto; }
            tr    { page-break-inside: avoid; page-break-after: auto; }
        }

        /* ── Print btn (screen only) ─────────────────── */
        .print-btn {
            position: fixed;
            bottom: 24px;
            right: 24px;
            background: #7c3aed;
            color: #fff;
            border: none;
            border-radius: 50px;
            padding: 12px 24px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 4px 20px rgba(124,58,237,0.4);
            display: flex;
            align-items: center;
            gap: 8px;
            font-family: 'Inter', sans-serif;
            z-index: 99;
        }
        .print-btn:hover { background: #6d28d9; }
        @media print { .print-btn { display: none; } }
    </style>
</head>
<body>

<div class="page">

    {{-- ── Header ──────────────────────────────────── --}}
    <div class="report-header">
        <div>
            <div class="company-name">{{ config('app.name', 'Toko') }}</div>
            <div class="company-sub">Sistem Manajemen Toko</div>
        </div>
        <div class="report-title-block">
            <div class="report-title">Laporan Arus Kas (Cash Flow)</div>
            <div class="report-period">
                Periode: {{ \Carbon\Carbon::parse($startDate)->translatedFormat('d F Y') }}
                s/d {{ \Carbon\Carbon::parse($endDate)->translatedFormat('d F Y') }}
            </div>
            @if($typeLabel !== 'Semua')
                <div class="report-period">Filter Tipe: <strong>{{ $typeLabel }}</strong></div>
            @endif
            <div class="report-meta">Dicetak: {{ now()->translatedFormat('d F Y, H:i') }} WIB</div>
        </div>
    </div>

    {{-- ── Summary Cards ───────────────────────────── --}}
    <div class="section-title">Ringkasan Keuangan</div>
    <div class="cards-grid">
        <div class="card card-income">
            <div class="card-label">Total Pemasukan</div>
            <div class="card-value text-green">{{ 'Rp ' . number_format($summary['total_income'], 0, ',', '.') }}</div>
            <div class="card-sub">Seluruh transaksi masuk</div>
        </div>
        <div class="card card-expense">
            <div class="card-label">Total Pengeluaran</div>
            <div class="card-value text-red">{{ 'Rp ' . number_format($summary['total_expense'], 0, ',', '.') }}</div>
            <div class="card-sub">Seluruh transaksi keluar</div>
        </div>
        <div class="card card-gross">
            <div class="card-label">Laba Kotor</div>
            <div class="card-value {{ $summary['gross_profit'] >= 0 ? 'text-purple' : 'text-red' }}">
                {{ 'Rp ' . number_format($summary['gross_profit'], 0, ',', '.') }}
            </div>
            <div class="card-sub">Omzet − HPP Barang Laku</div>
        </div>
        <div class="card card-net">
            <div class="card-label">Laba Bersih Op</div>
            <div class="card-value {{ $summary['net_profit'] >= 0 ? 'text-emerald' : 'text-red' }}">
                {{ 'Rp ' . number_format($summary['net_profit'], 0, ',', '.') }}
            </div>
            <div class="card-sub">Laba Kotor − Biaya Operasional</div>
        </div>
    </div>

    {{-- ── Analysis ─────────────────────────────────── --}}
    <div class="section-title">Analisa Keuangan</div>
    <div class="analysis-summary">
        <h4>📊 Ringkasan & Analisa Periode</h4>
        @php
            $netProfit    = $summary['net_profit'];
            $netCashflow  = $summary['net_cashflow'];
            $totalIncome  = $summary['total_income'];
            $totalExpense = $summary['total_expense'];
            $grossProfit  = $summary['gross_profit'];
            $cogs         = $summary['cogs'];
            $margin       = $totalIncome > 0 ? round(($grossProfit / $totalIncome) * 100, 1) : 0;
            $netMargin    = $totalIncome > 0 ? round(($netProfit / $totalIncome) * 100, 1) : 0;
            $expRatio     = $totalIncome > 0 ? round(($totalExpense / $totalIncome) * 100, 1) : 0;
        @endphp
        <div class="analysis-grid" style="margin-bottom:12px;">
            <div>
                <div class="analysis-row">
                    <span class="label">Belanja Kulakan (Aset)</span>
                    <span class="val text-amber">Rp {{ number_format($summary['total_purchase'], 0, ',', '.') }}</span>
                </div>
                <div class="analysis-row">
                    <span class="label">HPP (Modal Barang Laku)</span>
                    <span class="val text-red">Rp {{ number_format($cogs, 0, ',', '.') }}</span>
                </div>
                <div class="analysis-row">
                    <span class="label">Kembalian Pelanggan</span>
                    <span class="val text-blue">Rp {{ number_format($summary['total_change'], 0, ',', '.') }}</span>
                </div>
                <div class="analysis-row">
                    <span class="label">Margin Laba Kotor</span>
                    <span class="val {{ $margin >= 0 ? 'text-green' : 'text-red' }}">{{ $margin }}%</span>
                </div>
            </div>
            <div>
                <div class="analysis-row">
                    <span class="label">Margin Laba Bersih</span>
                    <span class="val {{ $netMargin >= 0 ? 'text-green' : 'text-red' }}">{{ $netMargin }}%</span>
                </div>
                <div class="analysis-row">
                    <span class="label">Rasio Beban Tunai thd Omzet</span>
                    <span class="val {{ $expRatio <= 80 ? 'text-green' : 'text-red' }}">{{ $expRatio }}%</span>
                </div>
                <div class="analysis-row">
                    <span class="label">Surplus Arus Kas Fisik</span>
                    <span class="val-lg {{ $netCashflow >= 0 ? 'text-green' : 'text-red' }}">
                        Rp {{ number_format($netCashflow, 0, ',', '.') }}
                    </span>
                </div>
                <div class="analysis-row">
                    <span class="label">Status Laba Bisnis</span>
                    <span class="highlight-box {{ $netProfit >= 0 ? 'hl-green' : 'hl-red' }}">
                        {{ $netProfit >= 0 ? '✔ PROFIT' : '✘ RUGI' }}
                    </span>
                </div>
            </div>
        </div>
        <div class="analysis-detail">
            @if($totalIncome == 0)
                <p>⚠ Tidak ada pemasukan pada periode ini. Pastikan transaksi penjualan sudah tercatat dengan benar.</p>
            @else
                <p>
                    Selama periode ini, total pemasukan sebesar
                    <span class="highlight-box hl-green">Rp {{ number_format($totalIncome, 0, ',', '.') }}</span>
                    dengan total pengeluaran
                    <span class="highlight-box hl-red">Rp {{ number_format($totalExpense, 0, ',', '.') }}</span>.
                    Margin laba bersih <strong>{{ $netMargin }}%</strong>
                    @if($netMargin >= 20) — performa <strong>sangat baik</strong>.
                    @elseif($netMargin >= 10) — performa <strong>cukup baik</strong>.
                    @elseif($netMargin >= 0) — performa <strong>tipis</strong>, perlu optimalisasi biaya.
                    @else — <strong>merugi</strong>, evaluasi pengeluaran segera.
                    @endif
                </p>
                @if($expRatio > 80)
                    <p>⚠ <strong>Rasio pengeluaran tinggi ({{ $expRatio }}%)</strong> — pertimbangkan efisiensi operasional untuk meningkatkan profitabilitas.</p>
                @endif
                @if($margin > $netMargin)
                    <p>📌 Selisih laba kotor dan laba bersih sebesar <strong>{{ round($margin - $netMargin, 1) }}%</strong> menunjukkan adanya biaya operasional diluar HPP yang cukup signifikan.</p>
                @endif
            @endif
        </div>
    </div>

    {{-- ── Transaction Table ──────────────────────── --}}
    <div class="section-title">
        Daftar Transaksi
        @if($typeLabel !== 'Semua')
            <span class="filter-tag">{{ $typeLabel }}</span>
        @endif
        <span style="font-size:10px;font-weight:400;color:#9ca3af;margin-left:auto;">{{ $transactions->count() }} transaksi</span>
    </div>

    <table class="data-table">
        <thead>
            <tr>
                <th style="width:28px">#</th>
                <th>Tanggal</th>
                <th>Tipe</th>
                <th>Kategori</th>
                <th class="right">Nominal</th>
                <th>Keterangan</th>
            </tr>
        </thead>
        <tbody>
        @php $rowNum = 0; @endphp
            @forelse($transactions as $t)
            @php $rowNum++; @endphp
            <tr>
                <td style="color:#9ca3af">{{ $rowNum }}</td>
                <td style="white-space:nowrap;color:#6b7280">{{ \Carbon\Carbon::parse($t->created_at)->format('d/m/Y H:i') }}</td>
                <td>
                    <span class="badge {{ $t->type === 'income' ? 'badge-income' : 'badge-expense' }}">
                        {{ $t->type === 'income' ? 'Pemasukan' : 'Pengeluaran' }}
                    </span>
                </td>
                <td style="color:#374151">{{ $t->category ?? '-' }}</td>
                <td class="right {{ $t->type === 'income' ? 'amount-income' : 'amount-expense' }}">
                    {{ $t->type === 'income' ? '+' : '-' }}Rp {{ number_format($t->amount, 0, ',', '.') }}
                </td>
                <td style="color:#6b7280;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ $t->description ?? '-' }}</td>
            </tr>
            @empty
            <tr>
                <td colspan="6" style="text-align:center;padding:24px;color:#9ca3af;">Tidak ada transaksi pada periode ini</td>
            </tr>
            @endforelse
        </tbody>
        <tfoot>
            <tr class="table-footer">
                <td colspan="4">TOTAL</td>
                <td style="text-align:right">
                    @php
                        $incTotal = $transactions->where('type','income')->sum('amount');
                        $expTotal = $transactions->where('type','expense')->sum('amount');
                    @endphp
                    @if($typeLabel === 'Semua')
                        <span style="color:#6ee7b7">+Rp {{ number_format($incTotal, 0, ',', '.') }}</span>
                        /
                        <span style="color:#fca5a5">-Rp {{ number_format($expTotal, 0, ',', '.') }}</span>
                    @elseif($typeLabel === 'Pemasukan')
                        <span style="color:#6ee7b7">+Rp {{ number_format($incTotal, 0, ',', '.') }}</span>
                    @else
                        <span style="color:#fca5a5">-Rp {{ number_format($expTotal, 0, ',', '.') }}</span>
                    @endif
                </td>
                <td></td>
            </tr>
        </tfoot>
    </table>

    {{-- ── Footer ───────────────────────────────── --}}
    <div class="report-footer">
        <div>
            <div>{{ config('app.name') }} — Laporan Arus Kas</div>
            <div>Periode {{ $startDate }} s/d {{ $endDate }} | Dicetak {{ now()->format('d/m/Y H:i') }}</div>
        </div>
        <div class="signature-block">
            <div class="signature-line"></div>
            <div style="font-size:10px;color:#374151;font-weight:500">Disetujui oleh</div>
        </div>
    </div>

</div>

<button class="print-btn no-print" onclick="window.print()">
    🖨️ Cetak / Simpan PDF
</button>

<script>
    // Auto-trigger print after fonts loaded
    window.addEventListener('load', () => {
        setTimeout(() => window.print(), 600);
    });
</script>

</body>
</html>
