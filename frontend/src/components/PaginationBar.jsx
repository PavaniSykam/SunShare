import { Pagination } from 'react-bootstrap';

export default function PaginationBar({ page, totalPages, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <div className="d-flex justify-content-between align-items-center mt-3">
      <span className="small text-muted">
        Page {page + 1} of {totalPages}
      </span>
      <Pagination size="sm" className="mb-0">
        <Pagination.Prev disabled={page <= 0} onClick={() => onPageChange(page - 1)} />
        <Pagination.Next disabled={page + 1 >= totalPages} onClick={() => onPageChange(page + 1)} />
      </Pagination>
    </div>
  );
}
