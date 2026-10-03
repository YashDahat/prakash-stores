// Resets window scroll to the top on every route change. Without this, React Router
// preserves the previous page's scroll offset, so navigating from a scrolled-down list
// (e.g. the products grid) into a detail page opens it mid/bottom of the page.
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}
