import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export const STATUSES = ['Tailored', 'Applied', 'Interview', 'Offer', 'Rejected', 'No response'] as const;
export const WORK_MODES = ['On-site', 'Hybrid', 'Remote'] as const;
export const JOB_TYPES = ['Full-time', 'Part-time', 'Werkstudent', 'Internship', 'Mini-job'] as const;
export type ApplicationStatus = (typeof STATUSES)[number];

/** Mirrors JobApplicationController's records on the backend. date is "YYYY-MM-DD". */
export interface JobApplication {
  id: string;
  cvId: string | null;
  company: string | null;
  position: string | null;
  location: string | null;
  workMode: string | null;
  jobType: string | null;
  jobUrl: string | null;
  date: string;
  status: ApplicationStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
export type ApplicationInput = Omit<JobApplication, 'id' | 'createdAt' | 'updatedAt'>;

/** Translation key part for a stored value, e.g. "No response" → "noResponse", "On-site" → "onSite". */
export function valueKey(value: string): string {
  return value.replace(/[-\s]+(\w)/g, (_, c: string) => c.toUpperCase()).replace(/^\w/, (c) => c.toLowerCase());
}

/** The dashboard's applications table; the auth interceptor adds the access token. */
@Injectable({ providedIn: 'root' })
export class ApplicationsApi {
  private readonly http = inject(HttpClient);

  list(): Promise<JobApplication[]> {
    return firstValueFrom(this.http.get<JobApplication[]>('/api/applications'));
  }
  create(input: ApplicationInput): Promise<JobApplication> {
    return firstValueFrom(this.http.post<JobApplication>('/api/applications', input));
  }
  update(id: string, input: ApplicationInput): Promise<JobApplication> {
    return firstValueFrom(this.http.put<JobApplication>(`/api/applications/${id}`, input));
  }
  remove(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`/api/applications/${id}`));
  }
}
