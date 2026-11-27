import { Directive, ElementRef, inject, OnDestroy, OnInit, output } from '@angular/core';

@Directive({
  selector: '[appScrollInfinito]',
})
export class ScrollInfinitoDirective implements OnInit, OnDestroy {
  private readonly elemento = inject(ElementRef<HTMLElement>);
  private observador?: IntersectionObserver;

  visible = output<void>();

  ngOnInit(): void {
    this.observador = new IntersectionObserver(
      (entradas) => {
        if (entradas[0].isIntersecting) {
          this.visible.emit();
        }
      },
      { rootMargin: '200px' },
    );
    this.observador.observe(this.elemento.nativeElement);
  }

  ngOnDestroy(): void {
    this.observador?.disconnect();
  }
}