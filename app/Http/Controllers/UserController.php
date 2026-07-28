<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\Employee;
use App\Models\User;

class UserController extends Controller
{
    public function index()
    {
        $users = User::query()->with('department')->orderBy('name')->get();
        $employees = Employee::with('department')->get()->keyBy(function ($emp) {
            return strtolower(trim($emp->name));
        });

        foreach ($users as $user) {
            $nameKey = strtolower(trim($user->name));
            $employee = $employees[$nameKey] ?? null;

            if ($employee) {
                // Override the department with the one from the Employee module
                $user->department_id = $employee->department_id;
                $user->setRelation('department', $employee->department);
            }
        }

        return response()->json($users);
    }

    public function store(StoreUserRequest $request)
    {
        $user = User::create($request->validated());
        $this->enrichWithEmployeeDepartment($user);

        return response()->json($user, 201);
    }

    public function update(UpdateUserRequest $request, User $user)
    {
        $data = $request->validated();

        if (empty($data['password'])) {
            unset($data['password']);
        }

        $user->update($data);
        $user = $user->fresh();
        $this->enrichWithEmployeeDepartment($user);

        return response()->json($user);
    }

    public function destroy(User $user)
    {
        $user->delete();

        return response()->json(['success' => true]);
    }

    private function enrichWithEmployeeDepartment(User $user)
    {
        $employee = Employee::with('department')
            ->whereRaw('LOWER(TRIM(name)) = ?', [strtolower(trim($user->name))])
            ->first();

        if ($employee) {
            $user->department_id = $employee->department_id;
            $user->setRelation('department', $employee->department);
        }
    }
}
