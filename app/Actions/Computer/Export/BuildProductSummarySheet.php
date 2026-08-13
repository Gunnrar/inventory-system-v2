<?php

namespace App\Actions\Computer\Export;

use App\Models\Product;
use PhpOffice\PhpSpreadsheet\Spreadsheet;

class BuildProductSummarySheet
{
    protected const COLUMNS = ['Product', 'Type', 'Computers Using', 'Computer Names'];

    public function __construct(
        protected ExcelSheetStyler $styler,
    ) {}

    public function handle(Spreadsheet $spreadsheet): void
    {
        $sheet = $spreadsheet->createSheet();
        $sheet->setTitle('Product Summary');

        foreach (self::COLUMNS as $i => $label) {
            $sheet->setCellValue("{$this->styler->columnLetter($i)}1", $label);
        }
        $this->styler->styleHeaderRow($sheet, 1, count(self::COLUMNS));

        $products = Product::with(['productAssignments.computer'])
            ->orderBy('type')
            ->orderBy('name')
            ->get();

        $row = 2;

        foreach ($products as $product) {
            $computerNames = $product->productAssignments
                ->pluck('computer.name')
                ->filter()
                ->unique()
                ->values();

            $sheet->setCellValue("A{$row}", $product->name);
            $sheet->setCellValue("B{$row}", $product->type);
            $sheet->setCellValue("C{$row}", $computerNames->count());
            $sheet->setCellValue("D{$row}", $computerNames->implode(', '));

            $row++;
        }

        $this->styler->autoSizeColumns($sheet, count(self::COLUMNS));
        $sheet->freezePane('A2');
    }
}
