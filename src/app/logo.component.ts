import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Logotipo SOAPP SUS 2027 (vetorial). */
@Component({
  selector: 'app-logo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg class="logo" viewBox="0 0 360 120" width="250" height="83" role="img" aria-label="SOAPP SUS 2027"><rect x="4" y="8" width="44" height="44" rx="9" fill="#0e7490"/><rect x="52" y="8" width="44" height="44" rx="9" fill="#14a3c7"/><rect x="4" y="56" width="44" height="44" rx="9" fill="#1f7a5a"/><rect x="52" y="56" width="44" height="44" rx="9" fill="#0b4f6c"/><g fill="#fff" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="28" text-anchor="middle"><text x="26" y="40">S</text><text x="74" y="40">O</text><text x="26" y="88">A</text><text x="74" y="88">P</text></g><text x="112" y="68" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="46" fill="#0b4f6c">SO<tspan fill="#1f7a5a">APP</tspan></text><rect x="112" y="78" width="62" height="24" rx="12" fill="#1f7a5a"/><text x="143" y="95" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="16" fill="#fff" text-anchor="middle">SUS</text><text x="352" y="97" font-family="Helvetica,Arial,sans-serif" font-weight="800" font-size="26" fill="#0b4f6c" text-anchor="end">2027</text></svg>`,
  styles: [':host { display: contents; }'],
})
export class LogoComponent {}
