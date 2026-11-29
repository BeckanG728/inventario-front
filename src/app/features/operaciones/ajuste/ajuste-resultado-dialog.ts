// src/app/features/operaciones/ajuste/ajuste-resultado-dialog.ts
import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { DateTimePipe } from '@shared/format/date-time.pipe';
import { Modal } from '@shared/ui/modal/modal';
import { Button } from '@shared/ui/button/button';
import { MovimientoResponse } from '@core/api/operaciones/operaciones.models';

@Component({
  selector: 'app-ajuste-resultado-dialog',
  standalone: true,
  imports: [Modal, Button, DateTimePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ajuste-resultado-dialog.html',
  styleUrl: './ajuste-resultado-dialog.css'
})
export class AjusteResultadoDialog {
  readonly ajuste = input<MovimientoResponse | null>(null);
  readonly isOpen = model<boolean>(false);
  readonly closed = output<void>();

  onClose(): void {
    this.isOpen.set(false);
    this.closed.emit();
  }
}
