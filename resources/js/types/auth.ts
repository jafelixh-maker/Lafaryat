// Perfiles base; el super admin puede crear otros
export type Role = 'super_admin' | 'admin' | 'employee' | (string & {});

export type User = {
    id: number;
    name: string;
    username: string;
    email: string | null;
    avatar?: string;
    role: Role | null;
    permissions?: string[];
    is_active?: boolean;
    access_expires_at?: string | null;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
};

/* @chisel-passkeys */
export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};
/* @end-chisel-passkeys */

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
