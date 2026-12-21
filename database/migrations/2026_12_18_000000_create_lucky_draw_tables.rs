use laravel::db::{self, Transaction};

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("employees", |table| {
            table.id();
            table.string("code").unique();
            table.string("name").default("");
            table.string("department").default("");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("prizes", |table| {
            table.id();
            table.integer("position");
            table.string("title");
            table.string("product");
            table.integer("quantity");
            table.big_integer("price");
            table.string("art").default("gift");
            table.string("image").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("winners", |table| {
            table.id();
            table.foreign_id("prize_id").constrained().cascade_on_delete();
            table.foreign_id("employee_id").constrained().cascade_on_delete();
            table.boolean("absent").default(false);
            table.timestamps();

            table.unique(["employee_id"]);
        })
        .await?;

    let prizes = [
        (1, "Giải Khuyến Khích", "Tai nghe Bluetooth Pisen BHD-TW13 (Chống ồn kép ANC + ENC)", 8, 749_000_i64, "earbuds"),
        (2, "Giải Ba", "Nồi áp suất điện Sunhouse 6 lít SHD1657", 4, 1_390_000, "cooker"),
        (3, "Giải Nhì", "Nồi chiên không dầu Sunhouse Mama SHD4094 12 lít", 2, 2_190_000, "airfryer"),
        (4, "Giải Nhất", "Máy lọc không khí Funiki HAP3503", 1, 3_290_000, "purifier"),
        (5, "Giải Đặc Biệt", "Điện thoại Samsung Galaxy A57 5G (8GB/128GB/Xám)", 1, 10_990_000, "phone"),
    ];
    let now = laravel::now();

    for (position, title, product, quantity, price, art) in prizes {
        db::query!(
            tx,
            "INSERT INTO prizes (position, title, product, quantity, price, art, created_at, updated_at)
             VALUES ({position}, {title}, {product}, {quantity}, {price}, {art}, {now}, {now})"
        )
        .insert()
        .await?;
    }

    Ok(())
}
