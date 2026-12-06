// Done criterion 2: pinch START -> 3,2,1,GO -> 4 racers run, heading forward, overtakes.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, waitUntil, findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {waitForGame, findButton, pinch, racers} from "./EbifryLeafHelpers"

@component
export class Ebifry2StartRaceScenario extends Scenario {
  async run(): Promise<void> {
    const g = await waitForGame()
    await pinch(findButton("StartButton"))
    await waitUntil(() => g.getState() === "Countdown", 3000, () => "state=" + g.getState())
    const tCount = getTime()
    await waitUntil(() => g.getState() === "Racing", 8000, () => "state=" + g.getState())
    const countdownSec = getTime() - tCount
    expect(countdownSec).toBeGreaterThan(1.5) // 3,2,1,GO is paced, not instant

    await sleep(2500)
    const rs = racers()
    expect(rs.length).toBe(4)
    for (const r of rs) expect(r.progress).toBeGreaterThan(0)

    // Heading: nose (+Z of yaw) points along direction of travel.
    const a = racers()
    await sleep(250)
    const b = racers()
    let minDot = 1
    for (let i = 0; i < 4; i++) {
      const d = b[i].worldPosition.sub(a[i].worldPosition)
      const len = Math.sqrt(d.x * d.x + d.z * d.z)
      if (len < 0.05) continue
      const yaw = b[i].yawDeg * Math.PI / 180
      const dot = (Math.sin(yaw) * d.x + Math.cos(yaw) * d.z) / len
      minDot = Math.min(minDot, dot)
    }
    expect(minDot).toBeGreaterThan(0.9)

    // Overtakes: rank order changes during the race.
    g.setTimeScale(6)
    const key = () => racers().slice().sort((x: any, y: any) => x.rank - y.rank).map((r: any) => r.index).join(",")
    const k0 = key()
    let changes = 0
    let last = k0
    const t0 = getTime()
    while (getTime() - t0 < 6 && g.getState() === "Racing") {
      await sleep(100)
      const k = key()
      if (k !== last) { changes++; last = k }
    }
    g.setTimeScale(1)
    expect(changes).toBeGreaterThan(0)
    print(`[LEAF-EBIFRY] C2 pass countdown=${countdownSec.toFixed(2)}s minDot=${minDot.toFixed(3)} rankChanges=${changes}`)
  }
}
