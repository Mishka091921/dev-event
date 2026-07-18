"use client";

import Image from "next/image";

const ExploreBTN = () => {
  return (
    <button
      type="button"
      id="explore-btn"
      className="mt-7 mx-auto text-white"
      onClick={() => console.log("Button clicked!")}
    >
      <a href="events">
        Explore Events
        <Image
          src="/icons/arrow-down.svg"
          alt="Arrow down"
          width={24}
          height={24}
        />
      </a>
    </button>
  );
};

export default ExploreBTN;
