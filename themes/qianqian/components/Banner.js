export const Banner = ({ title, description }) => (
  <header className='l-page-banner'>
    <div>
      <span>ARCHIVE RECORD</span>
      <b>QZ / DOCUMENT</b>
    </div>
    <h1>{title}</h1>
    {description && <p>{description}</p>}
  </header>
)
