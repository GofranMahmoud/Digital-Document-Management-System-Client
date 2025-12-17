import {HttpClient, HttpHeaders} from '@angular/common/http';
import {Injectable, inject, PLATFORM_ID} from '@angular/core';
import {Observable} from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { ConfigService } from './config.service';

@Injectable({
  providedIn: 'root'
})
export class CallServerService {
  private readonly platformId = inject(PLATFORM_ID);
  
  GetBlob(url: string): Observable<Blob> {
    try {
      const normalizedUrl = url.startsWith('/') ? url : '/' + url;
      return this.http.get(this.baseURL + normalizedUrl, { 
        headers: this.getHeaders(), 
        responseType: 'blob',
        withCredentials: true 
      });
    } catch (ex) {
      throw new Error(ex as string);
    }
  }
  get baseURL(): string {
    const url = this.configService.apiUrl || 'https://localhost:7175/api';
    console.log('CallServerService baseURL:', url);
    const cleanUrl = url.endsWith('/') ? url.slice(0, -1) : url;
    console.log('CallServerService cleanUrl:', cleanUrl);
    return cleanUrl;
  }

  username: string = '';
  constructor(private http: HttpClient, private configService: ConfigService) { }

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    if (isPlatformBrowser(this.platformId)) {
      const token = localStorage.getItem('authToken');
      const currentUser = localStorage.getItem('currentUser');
      
      if (token) {
        headers = headers.set('Authorization', `Bearer ${token}`);
        console.log('CallServerService - Authorization header added. Token length:', token.length);
        
        if (currentUser) {
          try {
            const user = JSON.parse(currentUser);
            console.log('CallServerService - Current user role:', user.roleName);
            console.log('CallServerService - Current user ID:', user.userId);
          } catch (e) {
            console.warn('CallServerService - Could not parse currentUser:', e);
          }
        }
      } else {
        console.warn('CallServerService - No auth token found in localStorage');
      }
    }

    return headers;
  }

  Post( url: string,objects: any[]): Observable<any> {
    try {
      const base = this.baseURL;
      
      const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
      
      let fullUrl: string;
      if (base.startsWith('http')) {
        const baseClean = base.endsWith('/') ? base.slice(0, -1) : base;
        fullUrl = `${baseClean}/${cleanUrl}`;
      } else {
        const baseClean = base.startsWith('/') ? base : `/${base}`;
        const baseFinal = baseClean.endsWith('/') ? baseClean.slice(0, -1) : baseClean;
        fullUrl = `${baseFinal}/${cleanUrl}`;
      }
      
      let body: any;
      if (objects.length > 1) {
        body = objects; 
      } else if (objects.length === 1) {
        body = objects[0]; 
      } else {
        body = {}; 
      }

      console.log('API Call - baseURL:', base);
      console.log('API Call - endpoint:', url);
      console.log('API Call - fullUrl:', fullUrl);
      console.log('API Call - request body:', JSON.stringify(body, null, 2));
      console.log('API Call - headers:', Object.fromEntries(this.getHeaders().keys().map(k => [k, this.getHeaders().get(k)])));

      return this.http.post(fullUrl, body, { 
        headers: this.getHeaders(), 
        withCredentials: true,
        responseType: 'json'
      });
    }
    catch (ex) {
      console.error('Post error:', ex);
      throw new Error(ex as string);
    }
  }

  Patch( url: string,objects: any[]): Observable<any> {
    try {
      var body;
      if (objects.length > 1) {
        body = JSON.parse(JSON.stringify(objects));
      } else {
        body = JSON.parse(JSON.stringify(objects))[0];
      }


      const normalizedUrl = url.startsWith('/') ? url : '/' + url;
      return this.http.patch(this.baseURL + normalizedUrl, body, { headers: this.getHeaders(), withCredentials: true });
    }
    catch (ex) {
      throw new Error(ex as string);
    }
  }

  Put( url: string,objects: any[]): Observable<any> {
    try {
      var body;
      if (objects.length > 1) {
        body = JSON.parse(JSON.stringify(objects));
      } else {
        body = JSON.parse(JSON.stringify(objects))[0];
      }

      const normalizedUrl = url.startsWith('/') ? url : '/' + url;
      return this.http.put(this.baseURL + normalizedUrl, body, { headers: this.getHeaders(), withCredentials: true });
    }
    catch (ex) {
      throw new Error(ex as string);
    }
  }

  Delete( url: string): Observable<any> {
    try {
      const normalizedUrl = url.startsWith('/') ? url : '/' + url;
      const fullUrl = this.baseURL + normalizedUrl;
      
      const headers = this.getHeaders();
      console.log('API DELETE Call - URL:', fullUrl);
      console.log('API DELETE Call - Headers:', Object.fromEntries(headers.keys().map(k => [k, headers.get(k)])));
      
      if (isPlatformBrowser(this.platformId)) {
        const token = localStorage.getItem('authToken');
        if (!token) {
          console.warn('API DELETE Call - No auth token found in localStorage');
        } else {
          console.log('API DELETE Call - Token found (length):', token.length);
        }
      }
      
      return this.http.delete(fullUrl, { 
        headers: headers, 
        withCredentials: true 
      });
    }
    catch (ex) {
      console.error('API DELETE Call - Error:', ex);
      throw new Error(ex as string);
    }
  }

  PostWithFormData(url: string, formData: FormData): Observable<any> {
    try {
      const normalizedUrl = url.startsWith('/') ? url : '/' + url;

      let headers = this.getHeaders();
      headers = headers.delete('Content-Type');
      
      if (isPlatformBrowser(this.platformId)) {
        const token = localStorage.getItem('authToken');
        if (token) {
          headers = headers.set('Authorization', `Bearer ${token}`);
        }
      }
      
      return this.http.post(this.baseURL + normalizedUrl, formData, {
        headers: headers,
        withCredentials: true
      });
    }
    catch (ex) {
      throw new Error(ex as string);
    }
  }

  async PostAsync( url: string,objects: any[]): Promise<any> {
    try {
      var body;
      if (objects.length > 1) {
        body = JSON.parse(JSON.stringify(objects));
      } else {
        body = JSON.parse(JSON.stringify(objects))[0];
      }

      const normalizedUrl = url.startsWith('/') ? url : '/' + url;
      const value = await this.http.post<any>(this.baseURL + normalizedUrl, body, { headers: this.getHeaders() }).toPromise();

      if (value.Description) {
        throw value;
      }

      return value;
    } catch (error: any) {
      if (error?.error?.Description?.includes('No Data')) {
        return null;
      }

      throw error;
    }
  }

  Get(url: string): Observable<any> {
    try {
      const normalizedUrl = url.startsWith('/') ? url : '/' + url;
      const fullUrl = this.baseURL + normalizedUrl;
      
      const headers = this.getHeaders();
      console.log('API GET Call - URL:', fullUrl);
      console.log('API GET Call - Headers:', Object.fromEntries(headers.keys().map(k => [k, headers.get(k)])));
      
      if (isPlatformBrowser(this.platformId)) {
        const token = localStorage.getItem('authToken');
        if (!token) {
          console.warn('API GET Call - No auth token found in localStorage');
        } else {
          console.log('API GET Call - Token found (length):', token.length);
        }
      }
      
      return this.http.get<any>(fullUrl, { 
        headers: headers,
        withCredentials: true 
      });
    } catch (ex) {
      console.error('API GET Call - Error:', ex);
      throw new Error(ex as string);
    }
  }

  GetCsr(url :string): Observable<any> {
    try {
      const normalizedUrl = url.startsWith('/') ? url : '/' + url;
      return this.http.get<any>(this.baseURL + normalizedUrl, { headers: this.getHeaders(), withCredentials: true, observe: 'response' });
    } catch (ex) {
      throw new Error(ex as string);
    }
  }
  
}
