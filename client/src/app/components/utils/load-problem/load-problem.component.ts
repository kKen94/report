import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { CONSTANTS } from '@constants';
import { fromServer } from '@helpers';
import type { LoadProblem } from '@models';
import { IconComponent } from '../icon/icon.component';

/**
 * What a page says when something does not load: why, and the way out. For a login that has expired the way out is this
 * same page, asked again to the server: the login answers first, and comes back here.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, NgTemplateOutlet],
  selector: 'report-load-problem',
  templateUrl: './load-problem.component.html',
})
export class LoadProblemComponent {
  private readonly router = inject(Router);

  /** Why it did not load. */
  readonly problem = input.required<LoadProblem>();
  /** Whether it is being tried again now. */
  readonly retrying = input(false);
  /** Whether the page still shows what it had before: then a line is enough. */
  readonly stale = input(false, { transform: booleanAttribute });
  /** What it means for the person, which that line says after the problem. */
  readonly consequence = input('Vedi l’ultima versione arrivata');
  /** The person asks to try again. */
  readonly retry = output();

  /** The words for the problem. */
  protected readonly words = computed(() => CONSTANTS.LOAD_PROBLEMS[this.problem()]);
  /** The address of the page, to be asked to the server. */
  protected readonly here = computed(() => fromServer(this.router.lastSuccessfulNavigation()?.finalUrl?.toString()));

  /** Tries again, unless it already is. */
  protected tryAgain(): void {
    if (!this.retrying()) this.retry.emit();
  }
}
