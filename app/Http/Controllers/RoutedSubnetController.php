<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreRoutedSubnetRequest;
use App\Http\Requests\UpdateRoutedSubnetRequest;
use App\Models\RoutedSubnet;
use App\Traits\AuthorizesPermissions;
use Illuminate\Http\Request;

class RoutedSubnetController extends Controller
{
    use AuthorizesPermissions;

    public function index(Request $request)
    {
        $this->checkPermission($request, 'specs', 'view');

        return response()->json(RoutedSubnet::orderBy('id')->get());
    }

    public function store(StoreRoutedSubnetRequest $request)
    {
        $this->checkPermission($request, 'specs', 'create');

        $subnet = RoutedSubnet::create($request->validated());

        return response()->json($subnet, 201);
    }

    public function update(UpdateRoutedSubnetRequest $request, RoutedSubnet $routedSubnet)
    {
        $this->checkPermission($request, 'specs', 'edit');

        $routedSubnet->update($request->validated());

        return response()->json($routedSubnet);
    }

    public function destroy(Request $request, RoutedSubnet $routedSubnet)
    {
        $this->checkPermission($request, 'specs', 'delete');

        $routedSubnet->delete();

        return response()->json(['success' => true]);
    }
}
