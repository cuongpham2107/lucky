export interface Employee {
    id: number;
    code: string;
    name: string;
    department: string;
    sort_order?: number;
}

export interface Prize {
    id: number;
    position: number;
    title: string;
    product: string;
    quantity: number;
    price: number;
    art: string;
    image: string | null;
}

export interface Winner {
    id: number;
    prize_id: number;
    employee_id: number;
    absent: boolean;
    created_at: string;
    employee?: Employee;
}

export interface SharedProps {
    name: string;
    draw_lock_required: boolean;
    draw_unlocked: boolean;
    [key: string]: unknown;
}
