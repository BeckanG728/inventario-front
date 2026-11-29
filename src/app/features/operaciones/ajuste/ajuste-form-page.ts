// src/app/features/operaciones/ajuste/ajuste-form-page.ts
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { ProductosApi } from '@core/api/productos/productos-api';
import { ProductoResponse } from '@core/api/productos/productos.models';
import { OperacionesApi } from '@core/api/operaciones/operaciones-api';
import { AjusteRequest, MovimientoResponse } from '@core/api/operaciones/operaciones.models';
import { construirRegistroUnidad, unidadesDeRegistro } from '@core/api/operaciones/unidad-registro';
import { parseApiError } from '@core/api/api-error';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Field } from '@shared/ui/field/field';
import { Button } from '@shared/ui/button/button';
import { Badge } from '@shared/ui/badge/badge';
import { AjusteConfirmDialog, AjusteConfirmacion } from './ajuste-confirm-dialog';
import { AjusteResultadoDialog } from './ajuste-resultado-dialog';

@Component({
  selector: 'app-ajuste-form-page',
  standalone: true,
  imports: [ReactiveFormsModule, PageHeader, Field, Button, Badge,
    AjusteConfirmDialog, AjusteResultadoDialog],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './ajuste-form-page.html',
  styleUrl: './ajuste-form-page.css'
})
export class AjusteFormPage implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly productosApi = inject(ProductosApi);
  private readonly operacionesApi = inject(OperacionesApi);
  private readonly destroyRef = inject(DestroyRef);

  readonly productos = signal<ProductoResponse[]>([]);
  readonly selectedProducto = signal<ProductoResponse | null>(null);

  // Buscador de repuestos (mismo patrón que registrar consumo).
  readonly searchControl = new FormControl<string>('', { nonNullable: true });
  readonly resultados = signal<ProductoResponse[]>([]);
  readonly loadingResultados = signal<boolean>(false);
  /** Contador de búsquedas: ignora respuestas que ya no son las más recientes. */
  private secuenciaBusqueda = 0;

  readonly submitting = signal<boolean>(false);
  readonly errorAlert = signal<string | null>(null);
  readonly lastSuccess = signal<MovimientoResponse | null>(null);
  readonly confirmacion = signal<AjusteConfirmacion | null>(null);
  readonly isConfirmOpen = signal(false);
  readonly isResultadoOpen = signal(false);
  private solicitudPendiente: AjusteRequest | null = null;

  readonly form = this.fb.group({
    productoId: [0, [Validators.required, Validators.min(1)]],
    cantidadFisica: [0, [Validators.required, Validators.min(0)]],
    justificacion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(255)]],
    unidadRegistro: [''],
    cantidadFisicaExacta: [0]
  });

  readonly unidadesRegistro = computed(() => unidadesDeRegistro(this.selectedProducto()));
  readonly permiteDecimal = computed(() => {
    const u = this.form.controls.unidadRegistro.value;
    return u === 'METRO' || u === 'ROLLO';
  });

  private readonly valoresFormulario = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue()
  });

  readonly variacionCalculada = computed(() => {
    this.valoresFormulario();
    const prod = this.selectedProducto();
    if (!prod) return 0;
    const exacta = this.form.controls.cantidadFisicaExacta.value;
    const fisica = exacta > 0 ? exacta * (prod.factorPresentacion ?? 1) : this.form.controls.cantidadFisica.value;
    return fisica - prod.stockActual;
  });

  ngOnInit(): void {
    // El buscador nunca se oculta: al escribir se consulta el catálogo completo.
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(query => {
        const texto = query.trim();
        if (texto) {
          this.buscarProductos(texto);
        } else {
          // Invalidar búsquedas en vuelo antes de restaurar el listado completo.
          this.secuenciaBusqueda++;
          this.resultados.set(this.productos());
          this.loadingResultados.set(false);
        }
      });

    this.cargarProductos();
  }

  cargarProductos(): void {
    this.productosApi.getProductosFrecuentes().subscribe({
      next: (frecuentes) => {
        const activos = frecuentes.filter(p => p.activo);
        this.productos.set(activos);
        if (!this.searchControl.value.trim()) {
          this.resultados.set(activos);
        }
      }
    });
  }

  /** GET /api/productos?page=0&size=20&nombre=<texto> — resultados del buscador. */
  buscarProductos(query: string): void {
    const secuencia = ++this.secuenciaBusqueda;
    this.loadingResultados.set(true);
    this.productosApi.listar({ page: 0, size: 20, nombre: query }).subscribe({
      next: resp => {
        if (secuencia !== this.secuenciaBusqueda) return;
        this.resultados.set(resp.content.filter(p => p.activo));
        this.loadingResultados.set(false);
      },
      error: () => {
        if (secuencia !== this.secuenciaBusqueda) return;
        this.resultados.set([]);
        this.loadingResultados.set(false);
      }
    });
  }

  /** Refresco tras registrar: respeta el modo activo (búsqueda o listado inicial). */
  private refrescarCatalogo(): void {
    const texto = this.searchControl.value.trim();
    if (texto) {
      this.buscarProductos(texto);
    } else {
      this.cargarProductos();
    }
  }

  /** Selecciona el producto y precarga el conteo físico con el stock vigente. */
  seleccionarProducto(prod: ProductoResponse): void {
    this.selectedProducto.set(prod);
    this.form.controls.productoId.setValue(prod.id);
    this.form.controls.cantidadFisica.setValue(prod.stockActual);
    this.form.controls.unidadRegistro.setValue(prod.unidadBaseCodigo || '');
    this.form.controls.cantidadFisicaExacta.setValue(0);
  }

  onSubmit(): void {
    if (this.submitting()) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(false);
    this.errorAlert.set(null);

    const raw = this.form.getRawValue();
    const req: AjusteRequest = {
      productoId: Number(raw.productoId),
      justificacion: raw.justificacion.trim(),
      ...construirRegistroUnidad(
        this.selectedProducto(),
        raw.unidadRegistro,
        Number(raw.cantidadFisica),
        raw.cantidadFisicaExacta || null,
        'cantidadFisica'
      )
    };

    const prod = this.selectedProducto();
    const exacta = raw.cantidadFisicaExacta > 0 ? raw.cantidadFisicaExacta : null;
    const fisica = exacta !== null && prod ? exacta * (prod.factorPresentacion ?? 1) : raw.cantidadFisica;
    this.solicitudPendiente = req;
    this.confirmacion.set({
      producto: prod ? `${prod.codigo} — ${prod.nombre}` : `Producto #${req.productoId}`,
      stockActual: prod?.stockActual ?? 0,
      nuevoConteo: fisica,
      variacion: fisica - (prod?.stockActual ?? 0),
      unidad: raw.unidadRegistro || prod?.unidadBaseCodigo || '',
      justificacion: req.justificacion
    });
    this.isConfirmOpen.set(true);
  }

  onCancelarConfirmacion(): void {
    this.isConfirmOpen.set(false);
    this.confirmacion.set(null);
    this.solicitudPendiente = null;
  }

  onConfirmar(): void {
    const req = this.solicitudPendiente;
    if (!req || this.submitting()) return;

    this.submitting.set(true);
    this.isConfirmOpen.set(false);
    this.operacionesApi.registrarAjuste(req).subscribe({
      next: (resp) => {
        this.submitting.set(false);
        this.lastSuccess.set(resp);
        this.isResultadoOpen.set(true);
        this.form.reset({
          productoId: 0,
          cantidadFisica: 0,
          justificacion: '',
          unidadRegistro: '',
          cantidadFisicaExacta: 0
        });
        this.selectedProducto.set(null);
        this.refrescarCatalogo();
      },
      error: (err) => {
        this.submitting.set(false);
        this.solicitudPendiente = null;
        const apiErr = parseApiError(err);
        this.errorAlert.set(apiErr.message || 'Error al registrar el ajuste de stock.');
      }
    });
  }

  onResultadoClosed(): void {
    this.isResultadoOpen.set(false);
    this.lastSuccess.set(null);
    this.solicitudPendiente = null;
  }

  productoError(): string | null {
    const ctrl = this.form.controls.productoId;
    if (ctrl.touched && ctrl.value < 1) return 'Debes seleccionar un producto válido.';
    return null;
  }

  cantidadFisicaError(): string | null {
    const ctrl = this.form.controls.cantidadFisica;
    if (ctrl.touched && ctrl.invalid) {
      if (ctrl.errors?.['required']) return 'La cantidad física es obligatoria.';
      if (ctrl.errors?.['min']) return 'La cantidad física no puede ser negativa.';
    }
    return null;
  }

  justificacionError(): string | null {
    const ctrl = this.form.controls.justificacion;
    if (ctrl.touched && ctrl.invalid) {
      if (ctrl.errors?.['required']) return 'La justificación es obligatoria.';
      if (ctrl.errors?.['minlength']) return 'Mínimo 5 caracteres de explicación.';
      if (ctrl.errors?.['maxlength']) return 'Máximo 255 caracteres.';
    }
    return null;
  }
}
