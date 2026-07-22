<?php

namespace App\Http\Controllers;

use App\Models\ComputerSpec;
use Illuminate\Http\Request;

class ComputerSpecController extends Controller
{
    public function index()
    {
        return response()->json(ComputerSpec::all());
    }

    public function store(Request $request)
    {
        $spec = new ComputerSpec();
        $spec->raw_json = $request->all();
        
        // Pre-fill to allow payload to take precedence
        $spec->fillFromRawJson();
        
        if (empty($spec->computer_name) && $request->hasHeader('X-File-Name')) {
            $spec->computer_name = pathinfo($request->header('X-File-Name'), PATHINFO_FILENAME);
        }
        
        $spec->save();

        return response()->json($spec, 217);
    }

    public function export()
    {
        $specs = ComputerSpec::all();
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ];
        
        $callback = function () use ($specs) {
            $file = fopen('php://output', 'w');
            // Basic columns expected by the tests
            fputcsv($file, [
                'computer_name', 
                'uuid', 
                'username', 
                'ip_address', 
                'mac_address', 
                'os_name', 
                'cpu_name', 
                'cpu_cores', 
                'cpu_threads', 
                'ram_capacity', 
                'gpu_name', 
                'storage_capacity'
            ]);
            
            foreach ($specs as $spec) {
                fputcsv($file, [
                    $spec->computer_name,
                    $spec->uuid,
                    $spec->username,
                    $spec->ip_address,
                    $spec->mac_address,
                    $spec->os_name,
                    $spec->cpu_name,
                    $spec->cpu_cores,
                    $spec->cpu_threads,
                    $spec->ram_capacity,
                    $spec->gpu_name,
                    $spec->storage_capacity,
                ]);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
