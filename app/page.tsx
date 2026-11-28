import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { Icon } from "./components/line-icon";

export default async function Home() {
  const { dictionary: d } = await getI18n();
  return <>
    <div className="home-intro"><h1>RemitLens</h1><p className="tagline">{d.appTagline}</p></div>
    <div className="home-links">
      <Link className="button primary home-primary" href="/capture"><Icon name="camera" /><span>{d.navCapture}</span><Icon name="arrow" /></Link>
      <Link className="home-link" href="/passbook"><Icon name="book" /><span>{d.navPassbook}</span><Icon name="arrow" /></Link>
      <Link className="home-link" href="/community"><Icon name="people" /><span>{d.navCommunity}</span><Icon name="arrow" /></Link>
    </div>
    <p className="muted prototype-note">{d.prototypeNote}</p>
  </>;
}
