/* eslint-disable react/no-array-index-key */

import { siteConfig } from '@/lib/config'
import CONFIG from '../config'

export const Brand = () => {
  const brands = siteConfig('PROXIO_BRANDS', [], CONFIG) || []

  return (
    <section id='brand' className='l-ticker' aria-label='实践领域'>
      <div className='l-ticker-track'>
        {[0, 1].map(group => (
          <div key={group} className='l-ticker-group' aria-hidden={group === 1}>
            {brands.map((item, index) => (
              <span key={`${group}-${index}`}>
                <i>{String(index + 1).padStart(2, '0')}</i>
                {item}
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
