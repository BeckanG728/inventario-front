// src/app/features/operaciones/ajuste/ajuste-confirm-dialog.ts
import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { Modal } from '@shared/ui/modal/modal';
import { Button, ButtonVariant } from '@shared/ui/button/button';

export interface AjusteConfirmacion {
  producto: string;
  stockActual: number;
  nuevoConteo: number;
  variacion: number;
  unidad: string;
  justificacion: string;
}

@Component({
  selector: 'app-ajuste-confirm-dialog',
  standalone: true,
  imports: [Modal, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ajuste-confirm-dialog.html',
  styleUrl: './ajuste-confirm-dialog.css'
})
export class AjusteConfirmDialog {
  readonly detalle = input<AjusteConfirmacion | null>(null);
  readonly isOpen = model<boolean>(false);
  readonly submitting = input<boolean>(false);
  readonly confirmVariant: ButtonVariant = 'primary';
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  onConfirm(): void {
    this.confirmed.emit();
  }

  onCancel(): void {
    this.isOpen.set(false);
    this.cancelled.emit();
  }
}
