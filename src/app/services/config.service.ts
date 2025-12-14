import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { lastValueFrom, map, Observable, shareReplay } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ConfigService {
    private config: any;

    constructor(private http: HttpClient) {}

    async loadConfig(): Promise<any> {
        try { 
            this.config = await lastValueFrom(
                this.http.get('/assets/environment/config.json'),
            );
            console.log('Config loaded, API URL:', this.config.apiUrl);
        } catch (error) {
            console.error('Error loading configuration:', error);
            // Don't reject, use default
            console.warn('Using default API URL: https://localhost:7175/api');
        }
    }

    get apiUrl(): string {
        // Default API URL if config is not loaded
        // Use full URL to avoid proxy issues
        return this.config?.apiUrl || 'https://localhost:7175/api';
    }

    get WorkflowHubUrl(): string {
        return this.config?.WorkflowHubUrl;
    }

    get reportApiUrl() {
        return this.config?.reportApiUrl;
    }

    async ensureConfigLoaded(): Promise<any> {
        if (this.config) {
            return this.config;
        }
        return this.loadConfig();
    }
}
