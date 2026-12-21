export const money = (n: number) => n.toLocaleString('vi-VN') + ' ₫';

/** Màu nhấn lấy theo màu thật của từng sản phẩm. */
const TINTS: Record<string, [string, string]> = {
    phone: ['rgba(160,140,255,.42)', '#cfc2ff'],
    purifier: ['rgba(80,170,255,.34)', '#8fd0ff'],
    airfryer: ['rgba(210,218,232,.26)', '#dfe5ee'],
    cooker: ['rgba(160,40,95,.5)', '#f0a0c4'],
    earbuds: ['rgba(255,255,255,.22)', '#f3f3f8'],
};

export const tierTint = (art: string): [string, string] => TINTS[art] ?? ['rgba(0,143,213,.35)', '#3bb8f3'];
