use rust_xlsxwriter::{Format, Workbook, XlsxError};

/// Builds a single-sheet workbook with a gold header row.
pub fn build(sheet_name: &str, headers: &[(&str, f64)], rows: Vec<Vec<String>>) -> Result<Vec<u8>, XlsxError> {
    let mut workbook = Workbook::new();
    let sheet = workbook.add_worksheet();
    let header = Format::new().set_bold().set_background_color("#F5C95B");

    sheet.set_name(sheet_name)?;

    for (col, (title, width)) in headers.iter().enumerate() {
        sheet.write_with_format(0, col as u16, *title, &header)?;
        sheet.set_column_width(col as u16, *width)?;
    }

    for (r, row) in rows.iter().enumerate() {
        for (c, value) in row.iter().enumerate() {
            sheet.write((r + 1) as u32, c as u16, value)?;
        }
    }

    workbook.save_to_buffer()
}
