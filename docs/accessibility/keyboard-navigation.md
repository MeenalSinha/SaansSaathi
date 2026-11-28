# Keyboard Navigation & Screen Reader Architecture

## 1. Focus Management
1. **Global Focus Ring:**
   - `:focus-visible` styles enforced via `--focus-ring-color: 31 77 58`, `--focus-ring-width: 2px`, and `--focus-ring-offset: 2px`.
   - Never suppressed with `outline: none` unless replaced by visible focus states.
2. **Skip-to-Content Link:**
   - Positioned as the first DOM element on every page (`<a href="#main" className="skip-link">`).
   - Visually hidden until focused by keyboard Tab, then fixed at the top-left with high contrast.
3. **Modal Focus Traps:**
   - All modals (e.g., Dialog, Preferences, Report Form) trap focus within the dialog container using standard React accessibility primitives.
   - Esc key closes modals and returns focus to the triggering element.

## 2. Screen Reader Announcers & Roles
- **Live Alert Feed:** Notification feed annotated with `role="feed"` and individual cards with `role="article"`.
- **Status Badges:** Color-coded badges include textual severity indicators (`tone="danger"`, text "CRITICAL", "SEVERE") rather than color alone.
- **Form Controls:** Every input, stepper, and toggle is paired with a `<label htmlFor="...">` or `aria-label`.
