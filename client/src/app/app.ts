import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

interface Message {
  id: number;
  author: string;
  text: string;
  created_at: string;
}

@Component({
  selector: 'app-root',
  imports: [FormsModule, DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private http = inject(HttpClient);

  messages: Message[] = [];
  author = '';
  text = '';
  loading = false;
  error = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.error = '';
    this.http.get<Message[]>('/api/messages').subscribe({
      next: (data) => {
        this.messages = data;
        this.loading = false;
      },
      error: () => {
        this.error = 'Could not reach the API.';
        this.loading = false;
      },
    });
  }

  add(): void {
    const text = this.text.trim();
    if (!text) return;
    const author = this.author.trim() || 'Anonymous';
    this.http.post<Message>('/api/messages', { author, text }).subscribe({
      next: (msg) => {
        this.messages = [msg, ...this.messages];
        this.text = '';
      },
      error: () => {
        this.error = 'Failed to post message.';
      },
    });
  }
}
