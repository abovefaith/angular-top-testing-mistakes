import { beforeEach, expect, it, describe } from "vitest";
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WeatherWidgetComponent } from './weather-widget.component';
import { By } from '@angular/platform-browser';
import { WeatherData } from './types';

describe.only(`WeatherWidgetComponent`, () => {
    let component: WeatherWidgetComponent;
    let fixture: ComponentFixture<WeatherWidgetComponent>;

    let widgetTestingData: WeatherData;

    beforeEach(async () => {
        fixture = TestBed.createComponent(WeatherWidgetComponent);
        component = fixture.componentInstance;
        await fixture.whenStable();
        widgetTestingData = {
            location: `Test Country`,
            sky: `🌧️`,
            temperature: 20,
        };
    });

    it(`should render weather data if provided`, async () => {
        fixture.componentRef.setInput('data', widgetTestingData);
        await fixture.whenStable();
        const locationEl = fixture.debugElement.query(By.css('.location'));
        const skyEl = fixture.debugElement.query(By.css('.sky-condition'));
        const temperatureEl = fixture.debugElement.query(By.css('.temperature'));

        expect(locationEl.nativeElement.textContent).toContain(widgetTestingData?.location);
        expect(skyEl.nativeElement.textContent).toContain(widgetTestingData?.sky);
        expect(temperatureEl.nativeElement.textContent).toContain(`${widgetTestingData?.temperature}`);
    });
    it(`should show "no-location" placeholder if no location provided`, async () => {
        widgetTestingData.location = undefined;
        fixture.componentRef.setInput('data', widgetTestingData);

        await fixture.whenStable();

        const noLocationEl = fixture.debugElement.query(By.css('[data-testId="no-location"]'));
        expect(noLocationEl).toBeTruthy();
    });
    it(`should emit (timeSpanChange) when time span changes`, async () => {
        await fixture.whenStable();
        let expectedOutput: string | undefined;
        component.timeSpanChange.subscribe((period) => {
            expectedOutput = period;
        });

        const selectEl = fixture.debugElement.query(By.css('[data-testId="time-span"]'));
        selectEl.nativeElement.value = 'tomorrow';
        selectEl.nativeElement.dispatchEvent(new Event('change'));

        expect(expectedOutput).toBe('tomorrow');
    });
});
