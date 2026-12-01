import { concatenateResources } from "../util/resources"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"

// The semantic field with its landscape, curve and outward block, as one group that renderPage
// sets right after the Literal meaning paragraph (01-12-2026, Marieke: "semantic field onder de
// literal meaning"): first the question and the drawing, then the word explained, then the map.
// A page without a Literal meaning keeps the group where it stands in the layout.
type FieldGroupConfig = { components: QuartzComponent[] }

export default ((config: FieldGroupConfig) => {
  const FieldGroup: QuartzComponent = (props: QuartzComponentProps) => (
    <div class="semantic-slot">
      {config.components.map((C) => (
        <C {...props} />
      ))}
    </div>
  )
  FieldGroup.afterDOMLoaded = concatenateResources(...config.components.map((c) => c.afterDOMLoaded))
  FieldGroup.beforeDOMLoaded = concatenateResources(...config.components.map((c) => c.beforeDOMLoaded))
  FieldGroup.css = concatenateResources(...config.components.map((c) => c.css))
  ;(FieldGroup as unknown as { inText: boolean }).inText = true
  return FieldGroup
}) satisfies QuartzComponentConstructor<FieldGroupConfig>
