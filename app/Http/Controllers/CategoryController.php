<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    public function store(Request $request)
    {
        $request->validate(['name' => 'required|string|max:100|unique:categories,name']);
        $category = Category::create(['name' => $request->name]);
        return response()->json($category);
    }

    public function index()
    {
        return response()->json(Category::orderBy('name')->get());
    }
}
