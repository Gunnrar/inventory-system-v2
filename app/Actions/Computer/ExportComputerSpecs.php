<?php

namespace App\Actions\Computer;

use App\Actions\Computer\Export\BuildOverviewSheet;
use App\Actions\Computer\Export\BuildProductSummarySheet;
use Illuminate\Http\Request;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExportComputerSpecs
{
    public function __construct(
        protected BuildOverviewSheet $buildOverviewSheet,
        protected BuildProductSummarySheet $buildProductSummarySheet,
    ) {}

    public function handle(Request $request): StreamedResponse
    {
        $filters = [
            'department' => $request->query('department'),
            'employee_id' => $request->query('employee_id'),
        ];

        $spreadsheet = new Spreadsheet;

        $this->buildOverviewSheet->handle($spreadsheet);
        $this->buildProductSummarySheet->handle($spreadsheet);

        $spreadsheet->setActiveSheetIndex(0);

        $writer = new Xlsx($spreadsheet);
        $filename = 'computer_specifications_'.now('Asia/Manila')->format('Ymd_Hi').'.xlsx';

        return new StreamedResponse(
            function () use ($writer) {
                $writer->save('php://output');
            }, 200, [
                'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'Content-Disposition' => "attachment; filename=\"{$filename}\"",
                'Cache-Control' => 'max-age=0',
            ]);
    }
}
