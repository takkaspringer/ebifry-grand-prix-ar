// Done criterion 1: table-top diorama visible, world-fixed, scale/move/reset.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {waitForGame, G} from "./EbifryLeafHelpers"

@component
export class Ebifry1DioramaScenario extends Scenario {
  async run(): Promise<void> {
    const g = await waitForGame()
    for (const n of ["DioramaRoot", "VirtualTable", "Props", "Track"]) {
      const so = findSceneObjectByName(n)
      expect(!!so).toBe(true)
      expect(so.isEnabledInHierarchy).toBe(true)
    }
    expect(findSceneObjectByName("Props").getChildrenCount()).toBeGreaterThan(0)

    const p0 = g.getDioramaPose()
    expect(p0.scale).toBeCloseTo(1.0, 2)
    // World-fixed: pose does not drift over time with no input.
    await sleep(1500)
    const p0b = g.getDioramaPose()
    expect(p0b.position.distance(p0.position)).toBeCloseTo(0, 2)

    g.scaleUp(); await sleep(300)
    expect(g.getDioramaPose().scale).toBeCloseTo(1.25, 2)
    g.scaleDown(); await sleep(300)
    expect(g.getDioramaPose().scale).toBeCloseTo(1.0, 2)

    const s = p0.position
    g.controlsUI.simulateMoveDrag([s, s.add(new vec3(2, 0, 1)), s.add(new vec3(6, 0, 4))])
    await sleep(300)
    const moved = g.getDioramaPose().position
    expect(moved.distance(s)).toBeGreaterThan(1)

    g.scaleUp(); await sleep(200)
    g.resetDiorama(); await sleep(300)
    const r = g.getDioramaPose()
    expect(r.position.distance(s)).toBeCloseTo(0, 1)
    expect(r.scale).toBeCloseTo(1.0, 2)
    print(`[LEAF-EBIFRY] C1 pass moved=${moved.distance(s).toFixed(2)}cm`)
  }
}
