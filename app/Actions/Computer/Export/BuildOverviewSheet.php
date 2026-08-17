<?php

namespace App\Actions\Computer\Export;

use App\Models\Computer;
use PhpOffice\PhpSpreadsheet\Spreadsheet;

class BuildOverviewSheet
{
    public function __construct(
        protected ExcelSheetStyler $styler,
        protected ComputerSpecRow $rowExtractor,
    ) {}

    public function handle(Spreadsheet $spreadsheet, array $filters = []): void
    {
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Overview');

        $columns = ComputerSpecRow::COLUMNS;
        $lastCol = $this->styler->columnLetter(count($columns) - 1);

        $sheet->setCellValue('A1', 'Exported: '.now('Asia/Manila')->format('F j, Y g:i A'));
        $sheet->mergeCells("A1:{$lastCol}1");
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(11);

        $headerRow = 3;
        foreach ($columns as $i => $label) {
            $sheet->setCellValue("{$this->styler->columnLetter($i)}{$headerRow}", $label);
        }
        $this->styler->styleHeaderRow($sheet, $headerRow, count($columns));

        $query = Computer::with(['employee.department', 'productAssignments.product'])
            ->orderBy('name');

        if (! empty($filters['department']) && $filters['department'] !== 'All') {
            $query->whereHas('employee.department', function ($q) use ($filters) {
                $q->where('name', $filters['department']);
            });
        }

        if (! empty($filters['employee_id'])) {
            $query->where('employee_id', $filters['employee_id']);
        }

        $computers = $query->get();

        $row = $headerRow + 1;

        foreach ($computers as $computer) {
            foreach ($this->rowExtractor->extract($computer) as $i => $value) {
                $sheet->setCellValue("{$this->styler->columnLetter($i)}{$row}", $value);
            }
            $row++;
        }

        $this->styler->autoSizeColumns($sheet, count($columns));
        $sheet->freezePane('A'.($headerRow + 1));
    }
}
