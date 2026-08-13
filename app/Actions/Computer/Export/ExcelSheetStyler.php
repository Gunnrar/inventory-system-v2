<?php

namespace App\Actions\Computer\Export;

use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class ExcelSheetStyler
{
    protected const HEADER_FILL = 'FF1F2937';

    protected const HEADER_FONT = 'FFFFFFFF';

    public function styleHeaderRow(Worksheet $sheet, int $row, int $columnCount): void
    {
        $lastCol = $this->columnLetter($columnCount - 1);
        $range = "A{$row}:{$lastCol}{$row}";

        $sheet->getStyle($range)->getFont()->setBold(true)->getColor()->setARGB(self::HEADER_FONT);
        $sheet->getStyle($range)->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB(self::HEADER_FILL);
        $sheet->getStyle($range)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
    }

    public function autoSizeColumns(Worksheet $sheet, int $columnCount): void
    {
        foreach (range(0, $columnCount - 1) as $i) {
            $sheet->getColumnDimension($this->columnLetter($i))->setAutoSize(true);
        }
    }

    public function columnLetter(int $index): string
    {
        return Coordinate::stringFromColumnIndex($index + 1);
    }
}
