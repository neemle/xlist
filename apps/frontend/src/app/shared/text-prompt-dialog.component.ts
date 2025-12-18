import { Component, Inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogActions, MatDialogContent, MatDialogRef, MatDialogTitle } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface TextPromptDialogData {
  title: string;
  label: string;
  placeholder?: string;
  initialValue?: string;
  required: boolean;
  confirmText?: string;
}

@Component({
  selector: 'xlist-text-prompt-dialog',
  imports: [
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  templateUrl: './text-prompt-dialog.component.html',
  styleUrl: './text-prompt-dialog.component.scss',
})
export class TextPromptDialogComponent {
  readonly valueControl: FormControl<string>;

  constructor(
    private readonly dialogRef: MatDialogRef<TextPromptDialogComponent, string>,
    @Inject(MAT_DIALOG_DATA) readonly data: TextPromptDialogData,
  ) {
    this.valueControl = new FormControl<string>(data.initialValue ?? '', {
      nonNullable: true,
      validators: data.required ? [Validators.required] : [],
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  confirm(): void {
    const value = this.valueControl.value.trim();
    if (this.data.required && !value) {
      return;
    }
    this.dialogRef.close(value);
  }
}

