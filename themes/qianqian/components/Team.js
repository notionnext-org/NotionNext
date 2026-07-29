export const Team = () => {
  return (
    <section id='team' className='l-section l-profile'>
      <div className='l-section-head'>
        <h2>至于我，还在不断展开。</h2>
        <p>QIANZHU / CHANGSHA / IDEAS IN MOTION</p>
      </div>

      <div className='l-profile-grid'>
        <div className='l-profile-sticky'>
          <figure className='l-profile-photo'>
            <div className='l-anonymous-subject' aria-label='千逐匿名人物档案'>
              <span className='l-anonymous-mark'>L</span>
              <div className='l-anonymous-code'>
                <span>SUBJECT</span>
                <b>QZ—001</b>
                <small>FACE WITHHELD / IDEAS VISIBLE</small>
              </div>
              <div className='l-anonymous-scan' />
            </div>
            <figcaption>
              <span>SUBJECT / 001</span>
              <b>千逐 · QIANZHU · LUCIEN</b>
            </figcaption>
          </figure>
          <p className='l-profile-note'>THINK WIDER · BUILD IN PUBLIC</p>
        </div>

        <div className='l-profile-copy'>
          <p>
            叫我千逐。计算机背景，IGNAI /
            洋来社发起者，也是一个在产品、技术与社区之间持续探索的年轻实践者。
          </p>
          <blockquote>
            看清问题，形成路径，连接资源，再把想法往前推进一点。
          </blockquote>

          <div className='l-about-prose'>
            <p>
              我对新工具、新方法和新的协作可能性保持敏感，也喜欢从一个看起来普通的问题里继续往下拆：它背后还有什么没有被说清楚，能否找到另一种解法，又能不能连接到更合适的人。
            </p>
            <p>
              我接触和理解产品从前期研究、需求发现、方案设计，到原型验证、资源协调和持续迭代的完整链路。不一定每次都亲自完成所有环节，但我习惯站在全局里判断：当前最重要的问题是什么，下一步应该验证什么，又需要哪些人一起加入。
            </p>
            <p>
              这个博客记录的，就是这些想法如何出现、如何被验证，又如何被现实慢慢修改。
            </p>
          </div>

          <div className='l-about-signature' aria-label='千逐的长期工作方向'>
            <span>LONG-TERM DESCRIPTION</span>
            <b>从问题出发，连接人、技术与可能性。</b>
            <small>
              PRODUCT THINKING / COMMUNITY BUILDING / OPEN COLLABORATION
            </small>
          </div>
        </div>
      </div>

      <style jsx global>{`
        #theme-qianqian .l-about-prose {
          display: grid;
          gap: 0;
          margin-top: 44px;
          border-top: 1px solid var(--l-line);
        }
        #theme-qianqian .l-about-prose p {
          margin: 0;
          padding: 20px 0;
          border-bottom: 1px solid var(--l-line);
          color: rgba(255, 255, 255, 0.68);
          font-size: 15px;
          line-height: 1.85;
        }
        #theme-qianqian .l-about-signature {
          display: grid;
          margin-top: 48px;
          padding: 32px;
          border: 1px solid var(--l-line);
          background: var(--l-ink);
          color: var(--l-paper);
        }
        #theme-qianqian .l-about-signature span,
        #theme-qianqian .l-about-signature small {
          font: 8px/1.4 var(--l-mono);
          letter-spacing: 0.14em;
          opacity: 0.48;
        }
        #theme-qianqian .l-about-signature b {
          max-width: 640px;
          margin: 52px 0 58px;
          font: 700 clamp(1.8rem, 3vw, 3.4rem) / 1.08 var(--l-sans);
          letter-spacing: -0.045em;
        }
        @media (max-width: 767px) {
          #theme-qianqian .l-profile {
            padding-top: 56px;
            padding-bottom: 56px;
          }
          #theme-qianqian .l-profile .l-section-head {
            margin-bottom: 40px;
          }
          #theme-qianqian .l-profile-photo {
            min-height: clamp(300px, 105vw, 400px);
            margin-bottom: 32px;
          }
          #theme-qianqian .l-profile-copy > p {
            font-size: 1.05rem;
            line-height: 1.68;
          }
          #theme-qianqian .l-profile-copy blockquote {
            margin: 32px 0;
            padding: 18px 0 18px 20px;
            font-size: 14px;
            line-height: 1.75;
          }
          #theme-qianqian .l-about-prose {
            margin-top: 32px;
          }
          #theme-qianqian .l-about-prose p {
            padding: 18px 0;
            font-size: 14px;
            line-height: 1.8;
          }
          #theme-qianqian .l-about-signature {
            margin-top: 36px;
            padding: 24px 20px;
          }
          #theme-qianqian .l-about-signature b {
            margin: 32px 0;
          }
        }
      `}</style>
    </section>
  )
}
