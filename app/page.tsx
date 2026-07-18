import { events } from "@/lib/constants";
import EventCard from "./components/EventCard";
import ExploreBTN from "./components/ExploreBTN";

export default function Home() {
  return (
    <section>
      <h1 className="text-center">
        The Hub for Every Dev <br /> Eveny You Can&apos;t Miss
      </h1>
      <p className="text-center mt-5">
        Hackathons,Meetups, and Conferences, All in One PLace
      </p>

      <ExploreBTN />
      <div className="mt-20 space-y-7">
        <h3>Featured Events</h3>
        <ul className="events list-none">
          {events.map((event, index) => (
            <li key={index} className="event-card">
              <EventCard {...event} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
