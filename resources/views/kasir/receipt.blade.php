<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Nota Transaksi - {{ $sale->invoice_no }}</title>
    <style>
        body { font-family: 'Courier New', Courier, monospace; font-size: 12px; margin: 0; padding: 10px; width: 300px; color: #000; background: #fff; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .divider { border-top: 1px dashed #000; margin: 8px 0; }
        .flex { display: flex; justify-content: space-between; }
        table { width: 100%; border-collapse: collapse; }
        td { padding: 4px 0; vertical-align: top; }
        .item-name { display: block; max-width: 140px; }
        @media print {
            body { width: 100%; padding: 0; margin: 0; }
            @page { margin: 0; width: 58mm; }
        }
    </style>
</head>
<body onload="window.print(); window.onafterprint = function(){ window.close(); }">
    <div class="text-center font-bold" style="font-size: 16px; margin-bottom: 4px;">{{ $storeName }}</div>
    <div class="text-center" style="margin-bottom: 8px;">Struk Pembelian</div>
    
    <div class="flex"><span>No:</span><span>{{ $sale->invoice_no }}</span></div>
    <div class="flex"><span>Tgl:</span><span>{{ \Carbon\Carbon::parse($sale->created_at)->format('d/m/Y H:i') }}</span></div>
    <div class="flex"><span>Kasir:</span><span>{{ $sale->user->name ?? 'Sistem' }}</span></div>
    
    <div class="divider"></div>
    
    <table>
        @foreach($sale->items as $item)
        <tr>
            <td colspan="2"><span class="item-name">{{ $item->product->name }}</span></td>
        </tr>
        <tr>
            <td style="padding-left: 10px;">
                @if($item->fraction_label)
                    {{ $item->qty }}x {{ $item->fraction_label }}
                @else
                    {{ $item->qty }} {{ $item->unit->unit_name ?? ($item->product->satuan->name ?? 'pcs') }}
                @endif
                x {{ number_format($item->unit_price, 0, ',', '.') }}
            </td>
            <td class="text-right">{{ number_format($item->subtotal, 0, ',', '.') }}</td>
        </tr>
        @endforeach
    </table>
    
    <div class="divider"></div>
    
    <div class="flex font-bold" style="font-size: 14px; margin-bottom: 4px;"><span>Total:</span><span>Rp {{ number_format($sale->total, 0, ',', '.') }}</span></div>
    <div class="flex"><span>Tunai:</span><span>Rp {{ number_format($sale->total + $sale->change, 0, ',', '.') }}</span></div>
    <div class="flex"><span>Kembali:</span><span>Rp {{ number_format($sale->change, 0, ',', '.') }}</span></div>
    
    <div class="divider"></div>
    
    <div class="text-center" style="margin-top: 12px; font-size: 10px;">
        Terima kasih atas kunjungan Anda<br>
        Barang yang sudah dibeli<br>tidak dapat dikembalikan
    </div>
</body>
</html>
