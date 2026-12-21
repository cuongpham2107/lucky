use std::collections::HashSet;
use std::io::Cursor;

use calamine::{Data, Reader, open_workbook_auto_from_rs};

/// One employee row read from the HR spreadsheet.
#[derive(Debug, Clone, PartialEq)]
pub struct RosterRow {
    pub code: String,
    pub name: String,
    pub department: String,
}

#[derive(Debug, Default)]
pub struct Roster {
    pub rows: Vec<RosterRow>,
    pub skipped: usize,
}

pub fn parse(file_name: &str, bytes: Vec<u8>) -> Result<Roster, String> {
    let cells = if file_name.to_lowercase().ends_with(".csv") {
        csv_cells(&bytes)
    } else {
        workbook_cells(bytes)?
    };

    Ok(rows_from(cells))
}

fn workbook_cells(bytes: Vec<u8>) -> Result<Vec<Vec<String>>, String> {
    let mut workbook =
        open_workbook_auto_from_rs(Cursor::new(bytes)).map_err(|e| format!("Không đọc được file Excel: {e}"))?;
    let sheet = workbook
        .sheet_names()
        .first()
        .cloned()
        .ok_or("File không có sheet nào")?;
    let range = workbook.worksheet_range(&sheet).map_err(|e| e.to_string())?;

    Ok(range.rows().map(|row| row.iter().map(cell_text).collect()).collect())
}

fn csv_cells(bytes: &[u8]) -> Vec<Vec<String>> {
    let text = String::from_utf8_lossy(bytes);
    let text = text.trim_start_matches('\u{feff}');
    let separator = match text.lines().next() {
        Some(header) if header.contains(';') && !header.contains(',') => ';',
        _ => ',',
    };

    text.lines()
        .map(|line| {
            line.split(separator)
                .map(|c| c.trim().trim_matches('"').to_string())
                .collect()
        })
        .collect()
}

/// Employee codes are five digits (00001–01000). Excel drops the leading zeros when the
/// column is typed as a number, so whole numbers that fit are padded back to that width.
const CODE_DIGITS: usize = 5;

fn cell_text(cell: &Data) -> String {
    let whole = |n: i64| match n {
        0..100_000 => format!("{n:0CODE_DIGITS$}"),
        _ => n.to_string(),
    };

    match cell {
        Data::Empty => String::new(),
        Data::String(s) => s.trim().to_string(),
        Data::Float(f) if f.fract() == 0.0 => whole(*f as i64),
        Data::Int(i) => whole(*i),
        other => other.to_string().trim().to_string(),
    }
}

/// Finds the header row (Mã NV / Họ tên / Phòng ban) in the first rows; without one, columns A, B, C are assumed...
fn rows_from(cells: Vec<Vec<String>>) -> Roster {
    let cells: Vec<Vec<String>> = cells.into_iter().filter(|r| r.iter().any(|c| !c.is_empty())).collect();
    let mut columns = (0, Some(1), Some(2));
    let mut start = 0;

    for (index, row) in cells.iter().enumerate().take(10) {
        let find = |keys: &[&str]| {
            row.iter().position(|c| {
                let c = c.to_lowercase();
                keys.iter().any(|k| c.contains(k))
            })
        };

        if let Some(code) = find(&["mã", "ma nv", "manv", "msnv", "code"]) {
            columns = (
                code,
                find(&["họ", "tên", "name"]),
                find(&["phòng", "bộ phận", "đơn vị", "department", "dept"]),
            );
            start = index + 1;
            break;
        }
    }

    let (code_col, name_col, department_col) = columns;
    let mut seen = HashSet::new();
    let mut roster = Roster::default();

    for row in cells.iter().skip(start) {
        let get = |col: Option<usize>| col.and_then(|i| row.get(i)).cloned().unwrap_or_default();
        let code = get(Some(code_col));

        if code.is_empty() || !seen.insert(code.to_lowercase()) {
            roster.skipped += 1;
            continue;
        }

        roster.rows.push(RosterRow {
            code,
            name: get(name_col),
            department: get(department_col),
        });
    }

    roster
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_columns_by_header_and_skips_duplicates() {
        let cells = vec![
            vec!["DANH SÁCH".into()],
            vec!["STT".into(), "Họ và tên".into(), "Mã NV".into(), "Phòng ban".into()],
            vec!["1".into(), "An".into(), "A01".into(), "Kho".into()],
            vec!["2".into(), "Bình".into(), "a01".into(), "Kho".into()],
            vec!["3".into(), "Châu".into(), "A02".into(), "".into()],
        ];

        let roster = rows_from(cells);

        assert_eq!(roster.rows.len(), 2);
        assert_eq!(
            roster.rows[0],
            RosterRow {
                code: "A01".into(),
                name: "An".into(),
                department: "Kho".into()
            }
        );
        assert_eq!(roster.skipped, 1);
    }

    #[test]
    fn restores_leading_zeros_excel_dropped_from_numeric_codes() {
        assert_eq!(cell_text(&Data::Float(735.0)), "00735");
        assert_eq!(cell_text(&Data::Int(1000)), "01000");
        assert_eq!(cell_text(&Data::String("00735".into())), "00735");
    }

    #[test]
    fn assumes_code_name_department_without_header() {
        let roster = parse("list.csv", "001,An,Kho\n002,Bình,Kế toán\n".as_bytes().to_vec()).unwrap();

        assert_eq!(roster.rows[1].code, "002");
        assert_eq!(roster.rows[1].department, "Kế toán");
    }
}
