/* eslint-disable react/no-unknown-property */
/**
 * 此处样式只对当前主题生效
 * 此处不支持tailwindCSS的 @apply 语法
 * @returns
 */
const Style = () => {
  return (
    <style jsx global>{`
      // 底色
      body {
        background-color: #eeedee;
      }
      .dark body {
        background-color: black;
      }

      // 菜单下划线动画
      #theme-next .menu-link {
        text-decoration: none;
        background-image: linear-gradient(#4e80ee, #4e80ee);
        background-repeat: no-repeat;
        background-position: bottom center;
        background-size: 0 2px;
        transition: background-size 100ms ease-in-out;
      }
      #theme-next .menu-link:hover {
        background-size: 100% 2px;
        color: #4e80ee;
      }

      #theme-next .notion-simple-table td,
      #theme-next .notion-simple-table th {
        border-color: rgba(148, 163, 184, 0.3) !important;
      }

      html.dark #theme-next .notion-table-header-inner,
      html.dark #theme-next .notion-table-row,
      html.dark #theme-next .notion-table-cell,
      html.dark #theme-next .notion-table-view-header-cell-inner,
      html.dark #theme-next .notion-simple-table td,
      html.dark #theme-next .notion-simple-table th {
        border-color: rgba(148, 163, 184, 0.38) !important;
      }
    `}</style>
  )
}

export { Style }
