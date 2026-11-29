// src/app/features/operaciones/entrada/entrada-confirm-dialog.ts
import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { CurrencyPipe } from '@shared/format/currency.pipe';
import { Modal } from '@shared/ui/modal/modal';
import { Button, ButtonVariant } from '@shared/ui/button/button';

export interface EntradaConfirmacion {
  producto: string;
  proveedor: string;
  cantidad: number;
  unidad: string;
  costoUnitario: number;
  total: number;
  stockActual: number;
}

@Component({
  selector: 'app-entrada-confirm-dialog',
  standalone: true,
  imports: [Modal, Button, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entrada-confirm-dialog.html',
  styleUrl: './entrada-confirm-dialog.css'
})
export class EntradaConfirmDialog {
  readonly detalle = input<EntradaConfirmacion | null>(null);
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
