export type * from './auth';
export type * from './navigation';
export type * from './ui';

import type { User } from './auth';
// ─── Paginación Laravel ───────────────────────────────────────────────────────

export interface PaginatedData<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number;
    to: number;
    links: { url: string | null; label: string; active: boolean }[];
}

// ─── Categoría ────────────────────────────────────────────────────────────────

export interface Category {
    id: number;
    parent_id: number | null;
    name: string;
    description: string | null;
    is_active: boolean;
    parent?: Category;
    children?: Category[];
    children_count?: number;
    products_count?: number;
    created_at: string;
    updated_at: string;
}

// ─── Laboratorio / Proveedor ──────────────────────────────────────────────────

export interface Laboratory {
    id: number;
    name: string;
    ruc: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
    contact_name: string | null;
    is_active: boolean;
    products_count?: number;
    created_at: string;
    updated_at: string;
}

// ─── Cliente ─────────────────────────────────────────────────────────────────

export interface Client {
    id: number;
    name: string;
    document: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    province: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

// ─── Producto ─────────────────────────────────────────────────────────────────

export interface Product {
    id: number;
    category_id: number;
    laboratory_id: number;
    name: string;
    slug: string;
    sku: string | null;
    barcode: string | null;
    active_ingredient: string | null;
    presentation: string | null;
    concentration: string | null;
    unit_measure: string;
    purchase_price: string;
    sale_price: string;
    min_stock: number;
    current_stock: number;
    description: string | null;
    requires_prescription: boolean;
    is_active: boolean;
    category?: Category;
    laboratory?: Laboratory;
    batches?: Batch[];
    active_batches?: Batch[];
    created_at: string;
    updated_at: string;
}

// ─── Lote ─────────────────────────────────────────────────────────────────────

export type BatchStatus = 'active' | 'expired' | 'depleted' | 'recalled';

export interface Batch {
    id: number;
    product_id: number;
    batch_number: string;
    manufacturing_date: string | null;
    expiration_date: string;
    initial_quantity: number;
    current_quantity: number;
    status: BatchStatus;
    product?: Product;
    created_at: string;
    updated_at: string;
}

// ─── Ingreso ──────────────────────────────────────────────────────────────────

export type EntryStatus = 'draft' | 'confirmed' | 'cancelled';

export interface EntryDetail {
    id: number;
    entry_id: number;
    product_id: number;
    batch_id: number;
    quantity: number;
    unit_price: string;
    subtotal: string;
    product?: Product;
    batch?: Batch;
}

export interface Entry {
    id: number;
    laboratory_id: number;
    user_id: number;
    entry_number: string;
    invoice_number: string | null;
    entry_date: string;
    total_amount: string;
    status: EntryStatus;
    notes: string | null;
    laboratory?: Laboratory;
    user?: User;
    details?: EntryDetail[];
    details_count?: number;
    created_at: string;
    updated_at: string;
}

// ─── Salida / Despacho ────────────────────────────────────────────────────────

export type DepartureStatus = 'draft' | 'confirmed' | 'cancelled';
export type DepartureType = 'sale' | 'transfer' | 'loss' | 'expired';
export type DocumentType = 'dni' | 'ruc' | 'ce' | 'passport' | 'other';

export interface DepartureDetail {
    id: number;
    departure_id: number;
    product_id: number;
    batch_id: number;
    quantity: number;
    unit_price: string;
    subtotal: string;
    product?: Product;
    batch?: Batch;
}

export interface Departure {
    id: number;
    user_id: number;
    departure_number: string;
    customer_document: string | null;
    customer_name: string | null;
    customer_document_type: DocumentType | null;
    departure_type: DepartureType;
    departure_date: string;
    total_amount: string;
    status: DepartureStatus;
    notes: string | null;
    user?: User;
    details?: DepartureDetail[];
    details_count?: number;
    created_at: string;
    updated_at: string;
}

// ─── Movimiento de stock ──────────────────────────────────────────────────────

export type MovementType =
    | 'entry'
    | 'exit'
    | 'transfer'
    | 'loss'
    | 'expired'
    | 'adjustment';

export interface StockMovement {
    id: number;
    product_id: number;
    batch_id: number;
    user_id: number;
    moveable_id: number | null;
    moveable_type: string | null;
    type: MovementType;
    quantity: number;
    stock_before: number;
    stock_after: number;
    reference: string | null;
    notes: string | null;
    moved_at: string;
    product?: Product;
    batch?: Batch;
    user?: User;
    created_at: string;
    updated_at: string;
}

// ─── Helpers de formularios ───────────────────────────────────────────────────

export interface SelectOption {
    id: number;
    name: string;
}

export interface PageProps {
    auth: {
        user: User;
    };
    flash?: {
        success?: string;
        error?: string;
    };
}
