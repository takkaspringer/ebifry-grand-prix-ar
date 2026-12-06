/**
 * EbifryGPDioramaController — owns the DioramaRoot transform only.
 * Stepped uniform scale, clamped XZ drag (Y locked), reset, editable gate.
 * DioramaRoot is a scene root, so world == local.
 */
@component
export class EbifryGPDioramaController extends BaseScriptComponent {
  @input scaleSteps: number[] = [0.75, 1.0, 1.25, 1.5];
  @input defaultStepIndex: number = 1;
  @input moveClampXCm: number = 15;
  @input moveClampZCm: number = 10;
  @input defaultPosition: vec3 = new vec3(0, -15, -50);

  private stepIndex: number = 1;
  private editable: boolean = true;
  private dragging: boolean = false;
  private grabOffsetX: number = 0;
  private grabOffsetZ: number = 0;

  onAwake(): void {
    if (!this.scaleSteps || this.scaleSteps.length === 0) {
      this.scaleSteps = [1.0];
    }
    if (!this.defaultPosition) {
      this.defaultPosition = new vec3(0, -15, -50);
    }
    this.editable = true;
    this.reset();
  }

  getScaleStep(): number {
    return this.scaleSteps[this.stepIndex];
  }

  getStepIndex(): number {
    return this.stepIndex;
  }

  canScaleUp(): boolean {
    return this.editable && this.stepIndex < this.scaleSteps.length - 1;
  }

  canScaleDown(): boolean {
    return this.editable && this.stepIndex > 0;
  }

  scaleUp(): boolean {
    if (!this.canScaleUp()) return false;
    this.stepIndex++;
    this.applyScale();
    return true;
  }

  scaleDown(): boolean {
    if (!this.canScaleDown()) return false;
    this.stepIndex--;
    this.applyScale();
    return true;
  }

  beginDrag(worldPoint: vec3): void {
    if (!this.editable || !worldPoint) return;
    const p = this.getSceneObject().getTransform().getWorldPosition();
    this.grabOffsetX = p.x - worldPoint.x;
    this.grabOffsetZ = p.z - worldPoint.z;
    this.dragging = true;
  }

  dragTo(worldPoint: vec3): void {
    if (!this.dragging || !this.editable || !worldPoint) return;
    const d = this.defaultPosition;
    const x = this.clamp(worldPoint.x + this.grabOffsetX, d.x - this.moveClampXCm, d.x + this.moveClampXCm);
    const z = this.clamp(worldPoint.z + this.grabOffsetZ, d.z - this.moveClampZCm, d.z + this.moveClampZCm);
    this.getSceneObject().getTransform().setWorldPosition(new vec3(x, d.y, z));
  }

  endDrag(): void {
    this.dragging = false;
  }

  isDragging(): boolean {
    return this.dragging;
  }

  reset(): void {
    this.dragging = false;
    const n = this.scaleSteps.length;
    this.stepIndex = Math.max(0, Math.min(n - 1, Math.floor(this.defaultStepIndex)));
    const d = this.defaultPosition;
    this.getSceneObject().getTransform().setWorldPosition(new vec3(d.x, d.y, d.z));
    this.applyScale();
  }

  setEditable(editable: boolean): void {
    this.editable = editable;
    if (!editable) this.dragging = false;
  }

  isEditable(): boolean {
    return this.editable;
  }

  getPose(): { position: vec3; scale: number } {
    return {
      position: this.getSceneObject().getTransform().getWorldPosition(),
      scale: this.getScaleStep(),
    };
  }

  private applyScale(): void {
    const s = this.scaleSteps[this.stepIndex];
    this.getSceneObject().getTransform().setLocalScale(new vec3(s, s, s));
  }

  private clamp(v: number, lo: number, hi: number): number {
    return Math.max(lo, Math.min(hi, v));
  }
}
