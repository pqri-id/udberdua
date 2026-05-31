<?php

namespace App\Http\Controllers;

use App\Models\SatuanOption;
use Illuminate\Http\Request;

class SatuanOptionController extends Controller
{
    public function store(Request $request)
    {
        $request->validate(['name' => 'required|string|max:100|unique:satuan_options,name']);
        $satuan = SatuanOption::create(['name' => $request->name]);
        return response()->json($satuan);
    }

    public function index()
    {
        return response()->json(SatuanOption::orderBy('name')->get());
    }
}
