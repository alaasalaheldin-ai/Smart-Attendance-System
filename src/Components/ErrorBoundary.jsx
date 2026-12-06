import { Component } from 'react'

// لو أي قيمة بايظة خلت صفحة ترمي خطأ، المستخدمة بتشوف رسالة وطريقة تكمّل
// بدل ما الشاشة تبقى بيضا.
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('render error', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="attendance-page">
        <div className="attendance-panel text-center" role="alert">
          <i className="bi bi-exclamation-triangle-fill" style={{ fontSize: '2rem', color: 'var(--gold)' }} aria-hidden="true" />
          <h2 className="mt-2">حصلت مشكلة في عرض الصفحة</h2>
          <p className="text-muted">
            البيانات المحفوظة على الجهاز زي ما هي. حدّثي الصفحة، ولو المشكلة رجعت اعملي نسخة احتياطية من الإعدادات.
          </p>
          <div className="d-flex gap-2 justify-content-center flex-wrap">
            <button type="button" className="btn-navy" onClick={() => window.location.reload()}>تحديث الصفحة</button>
            <button
              type="button"
              className="btn-outline-navy"
              onClick={() => { window.location.hash = '#/'; window.location.reload() }}
            >
              الرجوع للرئيسية
            </button>
          </div>
        </div>
      </div>
    )
  }
}
