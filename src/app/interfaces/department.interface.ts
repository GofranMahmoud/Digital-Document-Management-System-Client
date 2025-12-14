
export interface UpdateDepartment {
  name: string;
  isActive: boolean;
  updatedBy?: number | null;
}

export interface Department {
  id: number;
  name: string;
  isActive: boolean;
  employeeCount: number;
  createdAt?: string | null;
  updatedAt?: string | null;
}


export interface CreateDepartment {
  name: string;
  createdBy?: number | null;
}
