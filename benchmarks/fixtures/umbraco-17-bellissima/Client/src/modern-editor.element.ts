import { html, customElement, property } from '@umbraco-cms/backoffice/external/lit';
import { UmbLitElement } from '@umbraco-cms/backoffice/lit-element';

@customElement('atomic-modern-hero-editor')
export class AtomicModernHeroEditorElement extends UmbLitElement {
  @property({ type: String })
  value = '';

  override render() {
    return html`<uui-input .value=${this.value}></uui-input>`;
  }
}
