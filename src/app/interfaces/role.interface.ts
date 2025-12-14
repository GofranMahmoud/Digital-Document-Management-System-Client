
export interface UpdateRole {
  name: string;
  description?: string | null;
  updatedBy?: number | null;
}

export interface CreateRole {
  name: string;
  description?: string | null;
  createdBy?: number | null;
}

export interface Role {
  id: number;
  name: string;
  description?: string | null;
  userCount: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}
