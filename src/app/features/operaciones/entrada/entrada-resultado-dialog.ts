// src/app/features/operaciones/entrada/entrada-resultado-dialog.ts
import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { DateTimePipe } from '@shared/format/date-time.pipe';
import { CurrencyPipe } from '@shared/format/currency.pipe';
import { Modal } from '@shared/ui/modal/modal';
import { Button } from '@shared/ui/button/button';
import { EntradaResponse } from '@core/api/operaciones/operaciones.models';

@Component({
  selector: 'app-entrada-resultado-dialog',
  standalone: true,
  imports: [Modal, Button, DateTimePipe, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entrada-resultado-dialog.html',
  styleUrl: './entrada-resultado-dialog.css'
})
export class EntradaResultadoDialog {
  readonly entrada = input<EntradaResponse | null>(null);
  readonly isOpen = model<boolean>(false);
  readonly closed = output<void>();

  onClose(): void {
    this.isOpen.set(false);
    this.closed.emit();
  }
}
